import { calculatorsApi } from '../../api/calculators/index.js';
import { createResource, useResource } from '../catalog/catalog-store.js';

/**
 * "الآلة الحاسبة": the main page and each of its pages, cached for the visit like the catalogue and
 * revalidated when stale, when the tab becomes visible again, and right after an admin saves a
 * change in "إدارة الآلة الحاسبة".
 */
const indexResource = createResource(() => calculatorsApi.index());
const pageResources = new Map();

function pageResource(key) {
  if (!pageResources.has(key)) pageResources.set(key, createResource(() => calculatorsApi.page(key)));
  return pageResources.get(key);
}

/** @returns {{ data: { settings: object, pages: object[] } | null, loading: boolean, error: unknown, retry: () => void }} */
export const useCalculatorsIndex = () => useResource(indexResource);

/** @param {'tax' | 'advisor' | 'references'} key */
export const useCalculatorPage = (key) => useResource(pageResource(key));

/** Called by the Dashboard after every change. */
export function invalidateCalculators() {
  indexResource.invalidate();
  pageResources.forEach((resource) => resource.invalidate());
}

/** "300,000.5" (Latin digits with thousands separators, like the price list). */
export function formatAmount(value) {
  return Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '';
}

/** 0.015 -> "1.5%" (display of a rate returned by the backend). */
export function formatRate(rate) {
  if (!Number.isFinite(rate)) return '';
  return `${Number((rate * 100).toFixed(4)).toLocaleString('en-US', { maximumFractionDigits: 4 })}%`;
}
