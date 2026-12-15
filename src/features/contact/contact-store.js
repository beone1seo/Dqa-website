import { contactApi } from '../../api/contact/index.js';
import { createResource, useResource } from '../catalog/catalog-store.js';

const contactResource = createResource(() => contactApi.info());

export const useContactInfo = () => useResource(contactResource);

/** Called by the Dashboard after every change. */
export const invalidateContactInfo = () => contactResource.invalidate();
