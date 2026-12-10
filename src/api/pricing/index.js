import { api } from '../client.js';

/**
 * "أسعارنا" (GET /api/pricing): the page texts and the active price sections with their active
 * items, in the order set in the Dashboard ("إدارة الأسعار"). The mobile app reads the same API;
 * the website holds no price or text of its own.
 *
 * @returns {Promise<{ settings: { badge: string, tagline: string, heading: string, intro: string, note: string,
 *   currency: string, ctaTitle: string, ctaText: string, ctaLabel: string },
 *   sections: { id: string, title: string, shortTitle: string, icon: string, tone: 'orange' | 'navy',
 *   layout: 'list' | 'cards', expanded: boolean,
 *   items: { id: string, title: string, amount: number, period: string, badge: string, note: string }[] }[] }>}
 */
export const pricingApi = {
  get: () => api.get('/pricing'),
};
