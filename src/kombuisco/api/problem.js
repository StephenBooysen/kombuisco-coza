// RFC 9457 problem details for every /v1 error (R1.3). `type` is `/v1/problems/<code>`, which the API serves as a
// short description (K02-12); `title` is the same for every problem of a type, `detail` says what happened this time.

export const PROBLEMS = {
  'bad-request': { status: 400, title: 'The request could not be read', help: 'The body is not valid JSON, or a query parameter is not valid.' },
  'sign-in-required': { status: 401, title: 'Sign in first', help: 'Every /v1 route except the contract, these descriptions and the sign-in routes needs a factory token (Authorization: Bearer) or a signed-in session. A token that has expired or whose session has ended is refused the same way: refresh it, or sign in again.' },
  'sign-in-refused': { status: 403, title: 'The sign-in was refused', help: 'The identity provider\'s token was not accepted, the account is outside the allowed domains or tenant, or the person has no role in settings/access.yaml. The detail says which; it is meant to be shown on the sign-in page.' },
  forbidden: { status: 403, title: 'Your role does not allow this', help: 'Permissions come only from the roles in settings/access.yaml (a teammate\'s or service\'s from its own definition). The detail names the permission needed. A teammate or service never has approve, admin, hire or deploy.' },
  'not-found': { status: 404, title: 'Not found', help: 'No record, route or settings file has that name.' },
  'method-not-allowed': { status: 405, title: 'Method not allowed', help: 'The route exists, but not with this method. The Allow header lists the ones it takes.' },
  'not-acceptable': { status: 406, title: 'Not acceptable', help: 'Records come as application/json or text/markdown.' },
  'stale-revision': { status: 409, title: 'The record changed since you read it', help: 'Your If-Match named an older revision. The problem carries the current record as `current`: merge your change into it and send it again with its revision.' },
  'already-exists': { status: 409, title: 'Already exists', help: 'A record with that id or path is already in the folder.' },
  'payload-too-large': { status: 413, title: 'The body is too large', help: 'A request body may be at most 1 MiB.' },
  'unsupported-media-type': { status: 415, title: 'Send JSON', help: 'Send application/json, or application/merge-patch+json for a PATCH.' },
  invalid: { status: 422, title: 'The request is not valid', help: 'A field is missing, has a value it may not have, or cannot be changed.' },
  'revision-required': { status: 428, title: 'Send the revision you read', help: 'Every update needs If-Match with the revision (the ETag) you read, so a newer change is never overwritten. If-Match: * is not accepted.' },
  'provider-unavailable': { status: 503, title: 'The identity provider is not available', help: 'The provider could not be reached, or sign-in with it is not set up (its client id or tenant is not in the environment). Nothing was signed in; try again or ask an Admin.' },
  'budget-spent': { status: 403, title: 'This thread has no AI replies left', help: 'Each thread has an AI reply budget (six by default, set on its first post). Once it is spent, only a person can reply. The refusal is in the audit log.' },
  'approval-blocked': { status: 409, title: 'Approval is blocked', help: 'A must-pass check has not passed, or an upstream record is not accepted (for example an ADR). The detail says what to do first; the refusal is in the audit log (K05, R3.1).' },
  'product-retired': { status: 409, title: 'The product is retired', help: 'A retired product\'s records are read-only, and it gets no new work (K09, R5.4). It can be restored for 30 days after it was retired (POST /products/{id}/restore).' },
  'confirm-needed': { status: 409, title: 'Confirm the change', help: 'The change would remove links other records depend on; the detail names them. Send it again with confirm: true to make it (K09, R3.4).' },
  'wip-limit': { status: 409, title: 'The WIP limit is reached', help: 'A portfolio caps the portfolio epics in Implementing (K09, R6.4). The epic waits in Ready until one is done; the detail says how many are in progress.' },
  'decision-pending': { status: 409, title: 'A go/no-go decision is open', help: 'This move waits for lean portfolio management\'s go/no-go decision (K09, R6.3). Its approvers decide it with POST /decisions/{id}/decide.' },
  'store-busy': { status: 503, title: 'The factory folder is busy', help: 'Another change to the same record held its lock for more than 10 seconds. Nothing was written; try again.' },
  'store-error': { status: 500, title: 'Something went wrong', help: 'The factory could not finish the request. Nothing half-written is left behind: every write is a temporary file renamed into place.' },
};

export class Problem extends Error {
  constructor(code, detail, extra = {}) {
    super(detail ?? PROBLEMS[code]?.title ?? code);
    this.code = PROBLEMS[code] ? code : 'store-error';
    this.status = extra.status ?? PROBLEMS[this.code].status;
    this.extra = extra;
  }
}

/** The problem document for `code`. */
export function problemBody(code, detail, instance, extra = {}) {
  const known = PROBLEMS[code] ?? PROBLEMS['store-error'];
  const { status: _status, headers: _headers, ...members } = extra;
  return { type: `/v1/problems/${PROBLEMS[code] ? code : 'store-error'}`, title: known.title, status: extra.status ?? known.status, detail: detail ?? known.title, instance, ...members };
}
