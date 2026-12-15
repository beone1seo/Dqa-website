import { createContext } from 'react';

/** The SEO state of the current page, shared by SeoManager and the pages that override it. */
export const SeoContext = createContext(null);
