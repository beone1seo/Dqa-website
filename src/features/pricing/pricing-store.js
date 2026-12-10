import { pricingApi } from '../../api/pricing/index.js';
import { createResource, useResource } from '../catalog/catalog-store.js';

/**
 * The price list, cached for the visit like the catalogue and revalidated when stale, when the tab
 * becomes visible again, and right after an admin saves a change in "إدارة الأسعار".
 */
const pricingResource = createResource(() => pricingApi.get());

/** @returns {{ data: object | null, loading: boolean, error: unknown, retry: () => void }} */
export const usePricing = () => useResource(pricingResource);

/** Called by the Dashboard after every change. */
export const invalidatePricing = () => pricingResource.invalidate();

/** "4,000 جنيه مصري" (Latin digits with thousands separators, as in the design). */
export function formatPrice(amount, currency) {
  const value = Number.isFinite(amount) ? amount.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '';
  return [value, currency].filter(Boolean).join(' ');
}
