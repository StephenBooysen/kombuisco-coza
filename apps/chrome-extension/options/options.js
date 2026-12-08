// Settings: where KombuisCo is. Any address other than the localhost default needs the person's permission for that one
// origin (optional_host_permissions), asked for when they save.
import { checkKombuisCo, kombuiscoUrl, setKombuisCoUrl } from '../shared.js';

const form = document.getElementById('settings');
const input = document.getElementById('kombuisco-url');
const result = document.getElementById('result');

const notify = document.getElementById('notify');
input.value = await kombuiscoUrl();
notify.checked = (await chrome.storage.sync.get({ notify: true })).notify !== false;
notify.addEventListener('change', async () => {
  await chrome.storage.sync.set({ notify: notify.checked });
  result.textContent = notify.checked ? 'Notifications on.' : 'Notifications off. The toolbar still counts what needs you.';
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  let url;
  try {
    url = new URL(input.value);
  } catch {
    result.textContent = 'That is not a web address.';
    return;
  }
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') {
    result.textContent = 'Use an https address (http is only for localhost).';
    return;
  }
  if (url.hostname !== 'localhost') {
    const granted = await chrome.permissions.request({ origins: [`${url.origin}/*`] });
    if (!granted) {
      result.textContent = `Not saved: the extension needs your permission to reach ${url.origin}.`;
      return;
    }
  }
  await setKombuisCoUrl(url.origin);
  const check = await checkKombuisCo();
  result.textContent = check.ok ? `Saved. Connected to KombuisCo at ${check.url}.` : `Saved, but ${check.reason?.toLowerCase() || 'KombuisCo is not reachable'} at ${check.url}.`;
});
