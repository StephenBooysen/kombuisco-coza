// Home · a record (K08, R3.2): any record of the factory folder on the record page layout, the page a search result or
// a link to a record id opens. The record, its activity and its links come from the Factory API (/v1/records); its
// Commons tab from its work-item channel; a work item's flow from its gates. A gate opens on the gate page instead.
import { mountRecord, linksOf } from '/kombuisco/layouts/record.js';
import { v1, v1get } from '/js/frame/v1.js';

export const recordHref = (id) => `/home/records/${encodeURIComponent(id)}`;
const LINKS_SHOWN = 20;

export async function render(view, { params, ctx }) {
  const { t, signal } = ctx;
  const id = params.id;
  mountRecord(view, {
    t,
    id,
    signal,
    hrefOf: recordHref,
    load: async () => {
      const record = await v1get(`records/${encodeURIComponent(id)}`, { signal });
      if (record.type === 'gate') ctx.navigate(`/home/gates/${encodeURIComponent(record.id)}`, { absolute: true, replace: true });
      return record;
    },
    onLoad: (record) => ctx.setTitle(`${record.id} ${record.title ?? ''}`.trim()),
    gates: async (record) => (await v1get('approvals', { query: { record: record.id, limit: 10 }, signal })).items ?? [],
    tabs: {
      activity: async (record) => (await v1get(`records/${encodeURIComponent(record.id)}/activity`, { query: { limit: 50 }, signal })).items ?? [],
      commons: async (record) => {
        const channel = record.type === 'channel' ? record.id : record.channel ?? `${record.type}-${record.id}`;
        try {
          const { data } = await v1('GET', `commons/channels/${encodeURIComponent(channel)}/posts`, { query: { limit: 50 }, signal });
          return (data.items ?? []).map((p) => ({ ...p, title: p.title ?? t('layouts.record.open_commons'), href: `/commons/channels/${encodeURIComponent(channel)}` }));
        } catch (err) {
          if (err.status === 404) return []; // no channel yet: nothing has been posted about it
          throw err;
        }
      },
      links: async (record) => Promise.all(linksOf(record).slice(0, LINKS_SHOWN).map(async (l) => {
        const linked = await v1get(`records/${encodeURIComponent(l.id)}`, { signal }).catch(() => null);
        return { ...l, title: linked?.title ?? '', status: linked?.status ?? null, href: recordHref(l.id) };
      })),
    },
  });
}
