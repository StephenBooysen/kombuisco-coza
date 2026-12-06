// Reading requests and writing answers with plain Node.js req/res (no framework), so the API runs the same mounted in
// the host's Express app or on its own node:http server.
import { Problem, problemBody } from './problem.js';

const MAX_BODY = 1024 * 1024;
const JSON_TYPES = /^application\/(?:json|merge-patch\+json|[\w.+-]+\+json)\s*(?:;|$)/i;

export function sendJson(res, status, body, headers = {}) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(text), ...headers });
  res.end(text);
}

export function sendText(res, status, text, type, headers = {}) {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Content-Length': Buffer.byteLength(text), ...headers });
  res.end(text);
}

export function sendProblem(res, code, detail, instance, extra = {}) {
  if (res.headersSent) return res.end();
  const body = problemBody(code, detail, instance, extra);
  const text = JSON.stringify(body);
  res.writeHead(body.status, { 'Content-Type': 'application/problem+json; charset=utf-8', 'Content-Length': Buffer.byteLength(text), ...(extra.headers ?? {}) });
  res.end(text);
}

/** Whether the body is the record as markdown (K07.8): the whole file, front matter and body, replaces the record. */
export const isMarkdown = (req) => /^text\/markdown\b/i.test(req.headers['content-type'] ?? '');

/** The raw body as text, with the same size limit as JSON. */
export async function readRaw(req) {
  if (typeof req.body === 'string') return req.body;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Problem('payload-too-large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** The JSON body. The host's Express app may already have parsed application/json; anything else is read here. */
export async function readJson(req) {
  const type = req.headers['content-type'] ?? '';
  // Already read by the host's body parsers: JSON is used as it is; a form is not JSON.
  if (req.body !== undefined) {
    if (type && !JSON_TYPES.test(type)) throw new Problem('unsupported-media-type', `Send the body as JSON (it came as ${type}).`);
    return req.body ?? {};
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Problem('payload-too-large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text.trim()) return {};
  if (type && !JSON_TYPES.test(type)) throw new Problem('unsupported-media-type', `Send the body as JSON (it came as ${type}).`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Problem('bad-request', 'The body is not valid JSON.');
  }
}

/** The revision in If-Match: `"14"`, `W/"14"` or `14` give "14"; a missing header gives null; `*` is refused (K02-6). */
export function ifMatchOf(req) {
  const raw = req.headers['if-match'];
  if (raw === undefined || String(raw).trim() === '') return null;
  const value = String(raw).trim();
  if (value === '*') throw new Problem('revision-required', 'If-Match: * would overwrite whatever is there. Send the revision you read.');
  const m = /^(?:W\/)?"?(\d+)"?$/.exec(value);
  if (!m) throw new Problem('bad-request', `If-Match must be a revision such as "14" (it was ${value}).`);
  return m[1];
}

export const etag = (revision) => `"${revision}"`;

/** True when the client asked for the file as markdown rather than JSON. */
export const wantsMarkdown = (req) => /\btext\/markdown\b/i.test(req.headers.accept ?? '') && !/\bapplication\/json\b/i.test(req.headers.accept ?? '');
