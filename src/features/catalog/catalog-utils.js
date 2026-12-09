import { API_CONFIG } from '../../api/config.js';

/** Arabic-insensitive normalisation for search (alef / ya / ta marbuta forms, diacritics). */
export function normalizeArabic(text) {
  return String(text ?? '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
    .toLowerCase();
}

/** Text a service is searched by: its own copy plus every sub-service title, at every level. */
function searchText(service) {
  const parts = [service.category, service.title, service.description, service.keywords];
  const walk = (items) => {
    for (const item of items) {
      parts.push(item.title, item.listTitle);
      walk(item.children ?? []);
    }
  };
  walk(service.children ?? []);
  return parts.join(' ');
}

/** Services matching the query (all of them for an empty query). */
export function filterServices(services, query) {
  const q = normalizeArabic(query);
  if (!q) return services;
  return services.filter((service) => normalizeArabic(searchText(service)).includes(q));
}

/**
 * Resolves a slug path (e.g. ['<service-slug>', '<sub-service-slug>']) to the chain of nodes from the
 * main service down. Returns null when any slug is unknown (stale or mistyped link).
 * @param {import('./types.js').ServiceNode[]} tree
 * @param {string[]} path
 */
export function resolvePath(tree, path) {
  const chain = [];
  let level = tree;
  for (const slug of path) {
    const node = level.find((item) => item.slug === slug);
    if (!node) return null;
    chain.push(node);
    level = node.children ?? [];
  }
  return chain.length > 0 ? chain : null;
}

/** Website URL of a service node, by its slug path. */
export const servicePath = (path) => `/services/${path.map(encodeURIComponent).join('/')}`;

/** Image URL from the API: uploaded files are served by the backend (/uploads/...). */
export function assetUrl(url) {
  if (!url) return '';
  return url.startsWith('/') ? `${API_CONFIG.baseUrl}${url}` : url;
}

/** Href of the emergency button (or null when it opens an in-site destination). */
export function emergencyHref(action) {
  switch (action?.type) {
    case 'phone':
      return `tel:${action.value}`;
    case 'whatsapp':
      return `https://wa.me/${String(action.value).replace(/^\+/, '')}`;
    case 'url':
      return action.value;
    default:
      return null;
  }
}
