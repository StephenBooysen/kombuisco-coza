// GET /v1/events: the event log as server-sent events (R5.2, K02-2), filtered by product, work item or channel. A
// client that reconnects sends Last-Event-ID (or ?last_event_id= on its first connection) and gets every later event
// from the log files, once: the stream subscribes before it replays, holds live events back during the replay, and
// never sends an id it has already passed.

const HEARTBEAT_MS = 25_000;

/** True when the event belongs to what the client asked for. */
export function eventMatches(event, { product, workItem, channel }) {
  if (product && event.product !== product) return false;
  if (workItem && event.record !== workItem && event.epic !== workItem) return false;
  if (channel && event.channel !== channel) return false;
  return true;
}

export function createEventStream({ store, canSeeChannel, log = console }) {
  const open = new Set();

  async function handle({ req, res, query, actor }) {
    const filter = { product: query.get('product') || null, workItem: query.get('work_item') || null, channel: query.get('channel') || null };
    if (filter.channel && !(await canSeeChannel(actor, filter.channel))) return { problem: 'not-found', detail: `No channel ${filter.channel}.` };

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      // no-transform: the host's compression middleware must not buffer the stream.
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders?.();
    res.write('retry: 3000\n\n');

    let lastSent = req.headers['last-event-id'] || query.get('last_event_id') || '';
    const seen = new Map(); // channel -> may this person see it (asked once per stream)
    const visible = async (event) => {
      // CHG-020: someone who may not read records (the Commons only) gets only the Commons' events.
      if (!event.channel) return actor.can('read');
      if (!seen.has(event.channel)) seen.set(event.channel, await canSeeChannel(actor, event.channel));
      return seen.get(event.channel);
    };
    const deliver = async (event) => {
      if (res.writableEnded || String(event.id) <= lastSent) return;
      lastSent = String(event.id);
      if (!eventMatches(event, filter) || !(await visible(event))) return;
      res.write(`id: ${event.id}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
    };

    // In order, one at a time: checking a channel is asynchronous.
    let chain = Promise.resolve();
    const queue = (event) => {
      chain = chain.then(() => deliver(event)).catch((err) => log.warn?.(`kombuisco event stream: ${err.message}`));
    };
    let replaying = true;
    const held = [];
    const off = store.events.on((event) => (replaying ? held.push(event) : queue(event)));
    if (lastSent) for (const event of await store.events.since(lastSent)) queue(event);
    replaying = false;
    for (const event of held) queue(event);

    const beat = setInterval(() => res.write(': keep-alive\n\n'), HEARTBEAT_MS);
    beat.unref?.();
    const end = () => {
      clearInterval(beat);
      off();
      open.delete(end);
      if (!res.writableEnded) res.end();
    };
    open.add(end);
    req.on('close', end);
    return undefined;
  }

  return {
    handle,
    get open() {
      return open.size;
    },
    closeAll() {
      for (const end of [...open]) end();
    },
  };
}
