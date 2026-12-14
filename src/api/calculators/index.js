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
export const calculatorsApi = {
  /** Main page: texts and visible pages (with their tools' titles). */
  index: () => api.get('/calculators'),
  /** One page ('tax' | 'advisor' | 'references') with its visible tools. */
  page: (key) => api.get(`/calculators/pages/${encodeURIComponent(key)}`),
  /** @param {string} key @param {{ amount?: number|string, option?: string, answers?: Record<string, string> }} body */
  calculate: (key, body) => api.post(`/calculators/tools/${encodeURIComponent(key)}/calculate`, body, json),
};
