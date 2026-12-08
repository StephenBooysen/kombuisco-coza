// Secrets by name only (K03, R6). A settings file names a secret with a `*_ref` key whose value is the name of an
// environment variable (or, later, of a Secrets Vault entry); the value is read at the moment it is used and is never
// written to a file, an event, a log, a prompt or a response.

const NAME = /^[A-Z][A-Z0-9_]{1,63}$/;
/** A key that would hold a secret's value. Such a key must be a reference instead: `<key>_ref: ENV_NAME`. */
const SECRET_KEY = /(^|_)(secret|password|passwd|token|api_?key|private_?key|client_?secret|credentials?)$/i;

export function createSecrets({ env = process.env } = {}) {
  /** The value of the secret named `name`, or undefined. Names that are not environment-variable names give nothing. */
  function value(name) {
    if (typeof name !== 'string' || !NAME.test(name)) return undefined;
    const v = env[name];
    return typeof v === 'string' && v ? v : undefined;
  }
  return { value };
}

/**
 * The places in a settings document that hold a secret's value instead of naming it: [{ path, reason }]. A `*_ref`
 * must be an environment-variable name; a key that looks like a secret must not hold a string at all.
 */
export function secretProblems(data, prefix = '') {
  const out = [];
  if (!data || typeof data !== 'object') return out;
  for (const [key, v] of Object.entries(data)) {
    const at = prefix ? `${prefix}.${key}` : key;
    if (/_ref$/.test(key)) {
      if (v != null && (typeof v !== 'string' || !NAME.test(v))) out.push({ path: at, reason: `${at} must name an environment variable (capitals, digits and _), not hold a value` });
    } else if (SECRET_KEY.test(key) && typeof v === 'string' && v) {
      out.push({ path: at, reason: `${at} would keep a secret in settings: name it instead, as ${key}_ref: ENV_NAME` });
    } else if (v && typeof v === 'object') {
      out.push(...secretProblems(v, at));
    }
  }
  return out;
}
