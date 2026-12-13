import { contactApi } from '../../api/contact/index.js';
import { createResource, useResource } from '../catalog/catalog-store.js';

/**
 * Contact details and social links managed in "بيانات التواصل", cached for the visit like the
 * catalogue. The website holds no number, address or link of its own.
 */
const contactResource = createResource(() => contactApi.info());

export const useContactInfo = () => useResource(contactResource);

/** Called by the Dashboard after every change. */
export const invalidateContactInfo = () => contactResource.invalidate();
