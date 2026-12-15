import { api } from '../client.js';

const json = { headers: { 'Content-Type': 'application/json' } };

/**
 * "الآلة الحاسبة" (DQA_Dynamic_Client_System_v13.xlsx): every text, option and rule comes from the
 * backend, managed in the Dashboard ("إدارة الآلة الحاسبة"). Results are computed by the backend
 * (POST …/calculate), so the website and the mobile app always show the same figures; the website
 * holds no rate, threshold, fee or recommendation of its own.
 *
 * Result shapes (data.result):
 *  - simplified_tax: { amount, status: 'zero'|'band'|'above', rateLabel, rate, tax, message }
 *  - withholding_tax: { amount, option: { id, label }, rate, belowThreshold, withheld, net }
 *  - vat: { amount, option: { id, label }, rate, vat, total }
 *  - advisor: { answers: { question, option }[], recommendation|fee|documents: { label, status: 'approved'|'pending', text }, pending }
 */
/**
 * Tools the website does not show. "situation" is the workbook's quick health check ("الفحص الصحي
 * السريع لشركتك"), removed from the financial advisor (it stays editable in the Dashboard). Same rule
 * as the mobile app.
 */
const HIDDEN_KINDS = new Set(['situation']);
const visible = (tools) => (Array.isArray(tools) ? tools.filter((tool) => !HIDDEN_KINDS.has(tool?.kind)) : tools);

/**
 * Wording copied from the Excel workbook that means nothing on the website ("the yellow lists",
 * "type:" before choices that are dropdowns here). Applied to every text of the calculator pages.
 * @param {string} text
 */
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
