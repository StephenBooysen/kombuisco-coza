// The service worker: the toolbar button opens the KombuisCo side panel, and notifications (K07.4, R3). It keeps no state
// in memory (Chrome and Edge stop an idle service worker): what it has told the person is in chrome.storage.local.
//
// Notifications: every minute (chrome.alarms), and whenever the side panel hears a change on the factory's event
// stream, it reads the gates waiting for the person and the posts addressed to them, and tells them what is new:
// approvals waiting, blockers and replies. A notification names the record and the person, never what a post says.
// The toolbar badge counts what needs the person.
import { factory, notificationsOn, openPage } from './shared.js';
import { notificationsFor } from './kombuisco-client/notify.js';

const ALARM = 'kombuisco-check';
const STATE = 'notifyState';

function setUp() {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  chrome.alarms.create(ALARM, { periodInMinutes: 1 });
}
chrome.runtime.onInstalled.addListener(setUp);
chrome.runtime.onStartup.addListener(setUp);

let running = null;
/** One check at a time: a second request while one runs waits for it. */
function check() {
  running ??= run().finally(() => { running = null; });
  return running;
}

async function run() {
  const client = await factory();
  let inbox;
  let posts;
  try {
    const { [STATE]: before } = await chrome.storage.local.get(STATE);
    inbox = (await client.inbox()).items ?? [];
    posts = (await client.notifications({ since: before?.postsSince ?? undefined })).items ?? [];
    const result = notificationsFor(before ?? null, { inbox, posts, at: new Date().toISOString() });
    // lastNotified: what was told (title and message only), for the options page and the tests.
    await chrome.storage.local.set({ [STATE]: result.state, ...(result.notifications.length ? { lastNotified: result.notifications } : {}) });
    await chrome.action.setBadgeText({ text: result.needsYou ? String(result.needsYou) : '' });
    await chrome.action.setBadgeBackgroundColor({ color: '#C2471F' });
    if (await notificationsOn()) {
      for (const n of result.notifications) {
        chrome.notifications.create(n.id, { type: 'basic', iconUrl: 'icons/icon-128.png', title: n.title, message: n.message, contextMessage: 'KombuisCo' });
      }
    }
    return result;
  } catch {
    // Not signed in, or KombuisCo is not there: no badge, nothing told. The side panel says why.
    await chrome.action.setBadgeText({ text: '' });
    return null;
  }
}

chrome.alarms.onAlarm.addListener((alarm) => { if (alarm.name === ALARM) check(); });

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message?.type !== 'kombuisco:check') return undefined;
  check().then((r) => reply({ needsYou: r?.needsYou ?? null, told: r?.notifications ?? [] }));
  return true;
});

// A gate opens the approvals page; a post opens the Commons.
chrome.notifications.onClicked.addListener((id) => {
  openPage(id.startsWith('gate:') ? 'approvals' : 'commons', id.startsWith('gate:') ? `/${id.slice(5)}` : '');
  chrome.notifications.clear(id);
});
