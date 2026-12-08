// Runs on Jira issues, Bitbucket pull requests and Target Process cards (K07.2). It READS the page the person has open,
// only when the side panel asks, and tells the panel when the person moves to another item (these sites change pages
// without reloading). It never changes the page: no typing into fields, no clicks, no saves.
//
// What it gives the panel: the item's key, in the form the factory stores it in a work item's `external` list
// (`DEL-311`, `bitbucket:acme/checkout-web#42`, `tp:1234`), and a few facts to show. The panel sends only the key to
// KombuisCo, to find the linked record; the facts stay in the browser.
(() => {
  const JIRA_KEY = /\b([A-Z][A-Z0-9]{1,9}-\d+)\b/;
  const text = (selector) => document.querySelector(selector)?.textContent?.trim() || null;

  function jira() {
    const fromPath = location.pathname.match(/\/browse\/([A-Z][A-Z0-9]{1,9}-\d+)/);
    const fromQuery = new URLSearchParams(location.search).get('selectedIssue');
    const key = fromPath ? fromPath[1] : fromQuery && JIRA_KEY.test(fromQuery) ? fromQuery : null;
    return {
      kind: key ? 'jira-issue' : 'jira', system: 'Jira', site: location.host, url: location.href,
      key, external: key, label: key,
      summary: text('[data-testid="issue.views.issue-base.foundation.summary.heading"]'),
      type: text('[data-testid="issue.views.issue-base.foundation.change-issue-type.button"]'),
      status: text('[data-testid="issue.views.issue-base.foundation.status.status-field-wrapper"]'),
    };
  }

  function bitbucket() {
    const m = location.pathname.match(/^\/([^/]+)\/([^/]+)\/pull-requests\/(\d+)/);
    if (!m) return { kind: 'bitbucket', system: 'Bitbucket', site: location.host, url: location.href, key: null };
    const [, workspace, repo, number] = m;
    return {
      kind: 'bitbucket-pull-request', system: 'Bitbucket', site: location.host, url: location.href,
      key: `${workspace}/${repo}#${number}`, external: `bitbucket:${workspace}/${repo}#${number}`, label: `Pull request #${number} in ${workspace}/${repo}`,
      summary: text('[data-qa="pr-header-title"], h1'),
      status: text('[data-qa="pr-state-lozenge"], [data-testid="pr-state-lozenge"]'),
    };
  }

  function targetProcess() {
    const href = decodeURIComponent(location.href);
    const m = href.match(/\/entity\/(\d+)/) ?? href.match(/(?:userstory|bug|feature|task|request|epic)\/(\d+)/i);
    if (!m) return { kind: 'targetprocess', system: 'Target Process', site: location.host, url: location.href, key: null };
    return {
      kind: 'targetprocess-card', system: 'Target Process', site: location.host, url: location.href,
      key: m[1], external: `tp:${m[1]}`, label: `Target Process card ${m[1]}`,
      summary: text('.tau-entity-name, [data-entity-name], .entity-name'),
    };
  }

  function context() {
    if (/\.atlassian\.net$/.test(location.host)) return jira();
    if (location.host === 'bitbucket.org') return bitbucket();
    if (/\.tpondemand\.com$/.test(location.host)) return targetProcess();
    return null;
  }

  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message?.type === 'kombuisco:context') reply(context());
  });

  // A single-page app: watch the address and say when it changes.
  let last = location.href;
  setInterval(() => {
    if (location.href === last) return;
    last = location.href;
    chrome.runtime.sendMessage({ type: 'kombuisco:context-changed' }).catch(() => {});
  }, 1000);
})();
