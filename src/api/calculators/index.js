import { api } from '../client.js';

const json = { headers: { 'Content-Type': 'application/json' } };

const HIDDEN_KINDS = new Set(['situation']);
const visible = (tools) => (Array.isArray(tools) ? tools.filter((tool) => !HIDDEN_KINDS.has(tool?.kind)) : tools);

export function readableCalculatorText(text) {
  return text
    .replace(/\s*\((?:اختر\s+)?(?:إجاباتك\s+)?من\s+القوائم\s+الصفراء\)/g, '')
    .replace(/\s*(?:باللون|بالون)\s+الأصفر/g, '')
    .replace(/\(\s*اكتب\s*:\s*/g, '(')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/** Every string of a calculators response, made readable (see readableCalculatorText). */
function readable(value) {
  if (typeof value === 'string') return readableCalculatorText(value);
  if (Array.isArray(value)) return value.map(readable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, readable(item)]));
  return value;
}

export const calculatorsApi = {
  /** Main page: texts and visible pages (with their tools' titles). */
  index: () =>
    api.get('/calculators').then((data) => readable({ ...data, pages: (data?.pages ?? []).map((page) => ({ ...page, tools: visible(page.tools) })) })),
  /** One page ('tax' | 'advisor' | 'references') with its visible tools. */
  page: (key) => api.get(`/calculators/pages/${encodeURIComponent(key)}`).then((data) => readable({ ...data, tools: visible(data?.tools ?? []) })),
  /** @param {string} key @param {{ amount?: number|string, option?: string, answers?: Record<string, string> }} body */
  calculate: (key, body) => api.post(`/calculators/tools/${encodeURIComponent(key)}/calculate`, body, json).then(readable),
};
