// Errors the store library throws. Each carries the HTTP status and problem code the API answers with, so a route
// never has to translate them (RFC 9457 problem details, src/kombuisco/api/problem.js).

export class StoreError extends Error {
  constructor(message, { status = 500, code = 'store-error', ...extra } = {}) {
    super(message);
    this.name = 'StoreError';
    this.status = status;
    this.code = code;
    Object.assign(this, extra);
  }
}

/** The record does not exist. */
export const notFound = (what) => new StoreError(`${what} was not found.`, { status: 404, code: 'not-found' });

/** An update without If-Match (R2.2). */
export const revisionRequired = () => new StoreError(
  'Send the revision you read in If-Match, so a newer change is never overwritten.',
  { status: 428, code: 'revision-required' },
);

/** A stale If-Match (R2.3). `current` is the record as it is now, for the client to merge. */
export const staleRevision = (current, sent) => new StoreError(
  `This record changed since you read it: you sent revision ${sent}, it is now at ${current.revision}. Merge your change into the current record and send it again.`,
  { status: 409, code: 'stale-revision', current },
);

/** Something already exists where a create would write. */
export const alreadyExists = (what) => new StoreError(`${what} already exists.`, { status: 409, code: 'already-exists' });

/** Bad input: a bad path segment, a field that cannot change, a missing field. */
export const invalid = (message, extra = {}) => new StoreError(message, { status: 422, code: 'invalid', ...extra });

/** A lock was not free in time (K02-5). */
export const busy = (path) => new StoreError(
  `Another change to ${path} is still being written. Try again in a moment.`,
  { status: 503, code: 'store-busy' },
);
