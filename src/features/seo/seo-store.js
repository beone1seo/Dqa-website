import { api } from '../../api/client.js';
import { createResource, useResource } from '../catalog/catalog-store.js';

/**
 * SEO settings saved in the Dashboard (GET /api/seo/pages), cached for the visit like the
 * catalogue and refreshed when stale, when the tab becomes visible again, and after an admin saves.
 */
const seoResource = createResource(() => api.get('/seo/pages').then((payload) => payload.pages ?? []));

/** @returns {{ data: object[] | null, loading: boolean, error: unknown, retry: () => void }} */
export const useSeoSettings = () => useResource(seoResource);

/** Called by the Dashboard after saving or resetting a page. */
export const invalidateSeo = () => seoResource.invalidate();
