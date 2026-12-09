// What a file is, from its path and front matter: `{ id, type }`. Markdown records name themselves (`id`, `type` in the
// front matter). Settings are YAML files and are named by their path: `settings/models.yaml` is the settings record
// `models`, `settings/integrations/jira.yaml` is `integrations.jira`, and a teammate definition
// `settings/teammates/bo.yaml` is the teammate `bo` (K04.5).

const AREA_SETTINGS = /^(product)\/([a-z0-9-]+)\.ya?ml$/i;

export function identify(rel, data = {}) {
  const yaml = /\.ya?ml$/i.test(rel);
  if (yaml) {
    const teammate = /^settings\/teammates\/([^/]+)\.ya?ml$/i.exec(rel);
    if (teammate) return { id: String(data.id ?? teammate[1]), type: 'teammate' };
    const setting = /^settings\/(.+)\.ya?ml$/i.exec(rel);
    if (setting) return { id: settingsId(setting[1].split('/').join('.')), type: 'settings' };
    // K09: an area's own settings, at the top of its parts: `product/products.yaml` is `product.products`.
    const area = AREA_SETTINGS.exec(rel);
    if (area) return { id: settingsId(`${area[1]}.${area[2]}`), type: 'settings' };
    return { id: null, type: data.type ? String(data.type) : null };
  }
  return { id: data.id == null ? null : String(data.id), type: data.type == null ? null : String(data.type) };
}

/** The index id of a settings record, so it can never meet a record id such as EP-031. */
export const settingsId = (name) => `settings:${name}`;

/** The settings file a settings name lives in: `integrations.jira` → `settings/integrations/jira.yaml`. */
export const settingsPath = (name) => {
  const [first, ...rest] = String(name).split('.');
  if (first === 'product' && rest.length === 1) return `product/${rest[0]}.yaml`;
  return `settings/${String(name).split('.').join('/')}.yaml`;
};
