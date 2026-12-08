// A small JSON Schema checker for the contract test (K02 task 14): the subset openapi.yaml uses (type, with null in a
// type list; required; properties; additionalProperties; items; enum; const; minimum; maximum; pattern; allOf; $ref into
// #/components). Returns a list of messages; empty means the value fits.
import fs from 'node:fs';
import yaml from 'js-yaml';

export const OPENAPI_FILE = new URL('../../src/kombuisco/api/openapi.yaml', import.meta.url);
export const loadContract = () => yaml.load(fs.readFileSync(OPENAPI_FILE, 'utf8'));

export function resolveRef(doc, ref) {
  if (!ref.startsWith('#/')) throw new Error(`Only local $refs: ${ref}`);
  return ref.slice(2).split('/').reduce((node, key) => {
    if (node == null || !(key in node)) throw new Error(`$ref ${ref} does not resolve`);
    return node[key];
  }, doc);
}

/** Follows $ref until it reaches an object without one. */
export function deref(doc, node) {
  let n = node;
  while (n && n.$ref) n = resolveRef(doc, n.$ref);
  return n;
}

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const fits = (t, v) => typeOf(v) === t || (t === 'number' && typeof v === 'number');

export function check(doc, schema, value, at = '$') {
  const s = deref(doc, schema);
  if (!s || typeof s !== 'object' || !Object.keys(s).length) return [];
  const errors = [];
  if (s.allOf) for (const part of s.allOf) errors.push(...check(doc, part, value, at));
  if (s.type) {
    const types = Array.isArray(s.type) ? s.type : [s.type];
    if (!types.some((t) => fits(t, value))) return [...errors, `${at}: expected ${types.join(' or ')}, got ${typeOf(value)}`];
  }
  if (s.enum && !s.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) errors.push(`${at}: ${JSON.stringify(value)} is not one of ${s.enum.join(', ')}`);
  if ('const' in s && JSON.stringify(s.const) !== JSON.stringify(value)) errors.push(`${at}: ${JSON.stringify(value)} is not ${JSON.stringify(s.const)}`);
  if (typeof value === 'number') {
    if (s.minimum !== undefined && value < s.minimum) errors.push(`${at}: ${value} < ${s.minimum}`);
    if (s.maximum !== undefined && value > s.maximum) errors.push(`${at}: ${value} > ${s.maximum}`);
  }
  if (typeof value === 'string' && s.pattern && !new RegExp(s.pattern).test(value)) errors.push(`${at}: does not match ${s.pattern}`);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of s.required ?? []) if (!(key in value)) errors.push(`${at}: missing ${key}`);
    for (const [key, v] of Object.entries(value)) {
      if (s.properties?.[key]) errors.push(...check(doc, s.properties[key], v, `${at}.${key}`));
      else if (s.additionalProperties === false) errors.push(`${at}: unexpected ${key}`);
      else if (s.additionalProperties && typeof s.additionalProperties === 'object') errors.push(...check(doc, s.additionalProperties, v, `${at}.${key}`));
    }
  }
  if (Array.isArray(value) && s.items) value.forEach((v, i) => errors.push(...check(doc, s.items, v, `${at}[${i}]`)));
  return errors;
}

/** Every $ref in the document, so the test can show each one resolves. */
export function refsIn(node, out = []) {
  if (Array.isArray(node)) node.forEach((n) => refsIn(n, out));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === '$ref') out.push(v);
      else refsIn(v, out);
    }
  }
  return out;
}
