// The in-house front matter parser (K02 design: "The front matter parser is in-house; YAML goes through js-yaml").
// A record is `---`, YAML, `---`, then the markdown body. YAML is read with the CORE schema, so dates stay strings.
import yaml from 'js-yaml';
import { invalid } from './errors.js';

const YAML_OPTIONS = { schema: yaml.CORE_SCHEMA, lineWidth: 120, noRefs: true };
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/;

/** `{ data, body }` from a markdown file. A file with no front matter has empty data and the whole text as body. */
export function parseMarkdown(text, where = 'this file') {
  const match = FRONT.exec(String(text ?? ''));
  if (!match) return { data: {}, body: String(text ?? ''), front: false };
  let data;
  try {
    data = yaml.load(match[1], { schema: yaml.CORE_SCHEMA }) ?? {};
  } catch (err) {
    throw invalid(`The front matter of ${where} is not valid YAML: ${err.reason ?? err.message}`);
  }
  if (typeof data !== 'object' || Array.isArray(data)) throw invalid(`The front matter of ${where} must be a YAML mapping.`);
  return { data, body: match[2].replace(/^\r?\n/, ''), front: true };
}

/** A markdown file from front matter and a body. */
export function serializeMarkdown(data, body = '') {
  const text = String(body ?? '').replace(/\s+$/, '');
  return `---\n${dumpYaml(data)}---\n${text ? `\n${text}\n` : ''}`;
}

export function parseYaml(text, where = 'this file') {
  let data;
  try {
    data = yaml.load(String(text ?? ''), { schema: yaml.CORE_SCHEMA }) ?? {};
  } catch (err) {
    throw invalid(`${where} is not valid YAML: ${err.reason ?? err.message}`);
  }
  if (typeof data !== 'object' || Array.isArray(data)) throw invalid(`${where} must be a YAML mapping.`);
  return data;
}

export const dumpYaml = (data) => yaml.dump(stripUndefined(data), YAML_OPTIONS);

/**
 * Sets `revision:` in a file's text by changing that one line, so a hand-edited file keeps its comments, quoting and
 * key order (K02-4). Adds the line at the end of the front matter (or of the YAML) when there is none, and adds front
 * matter to a markdown file that has none.
 */
export function setRevisionLine(text, revision, kind) {
  const line = `revision: ${revision}`;
  const src = String(text ?? '');
  if (kind === 'yaml') {
    if (/^revision:.*$/m.test(src)) return src.replace(/^revision:.*$/m, line);
    return `${src.replace(/\s*$/, '')}\n${line}\n`;
  }
  const match = FRONT.exec(src);
  if (!match) return `---\n${line}\n---\n\n${src}`;
  const front = match[1];
  const updated = /^revision:.*$/m.test(front) ? front.replace(/^revision:.*$/m, line) : `${front}\n${line}`;
  return `---\n${updated}\n---\n${match[2]}`;
}

function stripUndefined(value) {
  if (Array.isArray(value)) return value.map(stripUndefined);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, stripUndefined(v)]));
  }
  return value;
}
