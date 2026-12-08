// The shared rules each app loads (.claude/steering/kombuisco.md) are generated from one source at the solution root
// (.claude/steering/kombuisco-shared-rules.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { steeringCopies } from '../scripts/sync-steering.js';

test('every app has an up-to-date copy of the shared rules (npm run steering:sync)', async () => {
  const copies = await steeringCopies();
  const stale = copies.filter((c) => !c.current).map((c) => c.repo);
  assert.deepEqual(stale, [], `out of date: ${stale.join(', ')}. Run npm run steering:sync`);
});
