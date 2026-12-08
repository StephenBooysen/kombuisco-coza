// The virtual file system behind the VS Code `kombuisco:` scheme (K07.8). It maps the factory's records to paths and
// reads and saves them through the records client (records.js), so every call is on the Factory API contract (K07.9).
//
// No VS Code import here: the extension (apps/kombuisco-vscode/extension.js) wraps this class in a FileSystemProvider and
// passes VS Code's FileSystemError constructors in, so this module runs and is tested in Node.
//
// Layout (what a person sees in the explorer):
//   /                      three folders
//   /products/<id>.md      a product record
//   /work-items/<id>.md    an idea, epic, feature, story, task or defect
//   /teammates/<id>.md     a teammate's definition

import { openRecord, saveRecord, StaleRevision, ApiProblem } from './records.js';

/** The folders, each with the record type that reads and writes its files and the list route it shows. */
export const FOLDERS = Object.freeze({
  products: { type: 'product', list: '/v1/products' },
  'work-items': { type: 'story', list: '/v1/work-items' }, // any work type: the route is the same for all of them
  teammates: { type: 'teammate', list: '/v1/teammates' },
  artifacts: { type: 'artifact', list: '/v1/artifacts' }, // PRDs, ADRs and technical designs (K07.6, "open the technical design")
});

// The patterns follow FOLDERS, so a folder added there opens here too.
const NAMES = Object.keys(FOLDERS).join('|');
const FILE = new RegExp(`^/(${NAMES})/([^/]+)\\.md$`);
const FOLDER = new RegExp(`^/(${NAMES})/?$`);

/** Where a path points: `{ kind: 'root' | 'folder' | 'file', folder?, id? }`, or null when the path names nothing. */
export function parsePath(path) {
  const p = String(path ?? '/').replace(/\/+$/, '') || '/';
  if (p === '/') return { kind: 'root' };
  if (FOLDER.test(p)) return { kind: 'folder', folder: FOLDER.exec(p)[1] };
  const file = FILE.exec(p);
  if (file) return { kind: 'file', folder: file[1], id: decodeURIComponent(file[2]) };
  return null;
}

export class FactoryFiles {
  /**
   * @param {object} o
   * @param {string} o.base          the factory's address, e.g. https://kombuisco.example.com (no trailing slash)
   * @param {string} [o.token]       a factory token (K03); sent as Bearer
   * @param {object} [o.headers]     extra headers on every call
   * @param {object} o.errors        { FileNotFound, NoPermissions, Unavailable, FileExists }: the host's error classes
   */
  constructor({ base, token, headers, errors }) {
    if (!base) throw new Error('FactoryFiles needs the factory address.');
    this.base = base.replace(/\/+$/, '');
    this.options = { token, headers };
    this.errors = errors ?? defaultErrors;
    // The revision each open file was read at, for its save's If-Match (K07.8). Keyed by path.
    this.etags = new Map();
  }

  /** `{ type: 'directory' | 'file', size, mtime }` for a path, or throws FileNotFound. */
  async stat(path) {
    const at = parsePath(path);
    if (!at) throw this.errors.FileNotFound(path);
    if (at.kind === 'root' || at.kind === 'folder') return { type: 'directory', size: 0, mtime: 0, ctime: 0 };
    const { text, etag } = await this.#open(path, at);
    return { type: 'file', size: Buffer.byteLength(text, 'utf8'), mtime: 0, ctime: 0, etag };
  }

  /** The entries of a folder as `[name, 'directory' | 'file']`, every page of the list (K07.8). */
  async readDirectory(path) {
    const at = parsePath(path);
    if (!at || at.kind === 'file') throw this.errors.FileNotFound(path);
    if (at.kind === 'root') return Object.keys(FOLDERS).map((name) => [name, 'directory']);
    const ids = await this.#allIds(FOLDERS[at.folder].list);
    return ids.map((id) => [`${id}.md`, 'file']);
  }

  /** A record's markdown, as bytes. The revision is remembered for the next save. */
  async readFile(path) {
    const at = parsePath(path);
    if (!at || at.kind !== 'file') throw this.errors.FileNotFound(path);
    const { text } = await this.#open(path, at);
    return Buffer.from(text, 'utf8');
  }

  /**
   * Saves the file's markdown with the revision it was read at. Throws the records client's StaleRevision when someone
   * else saved first: the extension shows Compare, Take theirs or Reapply mine (brief §7). Creating a file is refused:
   * records are made through the factory's own routes, not by a new file.
   */
  async writeFile(path, content, { create = false } = {}) {
    const at = parsePath(path);
    if (!at || at.kind !== 'file') throw this.errors.FileNotFound(path);
    if (create) throw this.errors.NoPermissions('Records are made through the factory, not from the editor.');
    if (!this.etags.has(path)) await this.#open(path, at); // the revision the person is editing from
    const text = Buffer.from(content).toString('utf8');
    try {
      const saved = await saveRecord(this.base, FOLDERS[at.folder].type, at.id, text, { ...this.options, etag: this.etags.get(path) });
      this.etags.set(path, saved.etag);
      return saved;
    } catch (err) {
      if (err instanceof StaleRevision) throw err;
      if (err instanceof ApiProblem && err.status === 403) throw this.errors.NoPermissions(err.message);
      throw this.errors.Unavailable(err.message);
    }
  }

  /** The text and ETag of a file, reading it from the factory and remembering the ETag. */
  async #open(path, at) {
    try {
      const opened = await openRecord(this.base, FOLDERS[at.folder].type, at.id, this.options);
      this.etags.set(path, opened.etag);
      return { text: opened.text, etag: opened.etag };
    } catch (err) {
      if (err instanceof ApiProblem && err.status === 404) throw this.errors.FileNotFound(path);
      if (err instanceof ApiProblem && err.status === 403) throw this.errors.NoPermissions(err.message);
      throw this.errors.Unavailable(err.message);
    }
  }

  /** Every id in a list route, following the cursor. */
  async #allIds(route) {
    const ids = [];
    let cursor = null;
    do {
      const url = new URL(route, this.base);
      url.searchParams.set('limit', '200');
      if (cursor) url.searchParams.set('cursor', cursor);
      const res = await fetch(url, { headers: this.#headers() });
      if (!res.ok) throw this.errors.Unavailable(`The list answered ${res.status}.`);
      const page = await res.json();
      for (const item of page.items ?? []) ids.push(item.id);
      cursor = page.next_cursor ?? null;
    } while (cursor);
    return ids;
  }

  #headers() {
    const { token, headers = {} } = this.options;
    return { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers, accept: 'application/json' };
  }
}

/** Plain errors, for tests and for hosts that have no FileSystemError. The extension passes vscode's own. */
const defaultErrors = {
  FileNotFound: (p) => Object.assign(new Error(`File not found: ${p}`), { code: 'FileNotFound' }),
  FileExists: (p) => Object.assign(new Error(`File exists: ${p}`), { code: 'FileExists' }),
  NoPermissions: (m) => Object.assign(new Error(m), { code: 'NoPermissions' }),
  Unavailable: (m) => Object.assign(new Error(m), { code: 'Unavailable' }),
};
