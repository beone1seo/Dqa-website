import { useEffect, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';

/** "7,500 جنيه مصري / شهريًا" */
export function formatPrice(option) {
  if (!option) return '';
  const amount = Number(option.amount).toLocaleString('ar-EG');
  return `${amount} ${option.currency}${option.period ? ` / ${option.period}` : ''}`;
}

/**
 * Items of "أسعارنا" (GET /api/admin/pricing/options), loaded once per editor. Each option says
 * whether customers can see it now (`available`: item and section active, amount above zero).
 */
export function usePriceOptions() {
  const [state, setState] = useState({ status: 'loading', options: [], error: null });
  useEffect(() => {
    let active = true;
    adminApi
      .pricingOptions()
      .then(({ options }) => active && setState({ status: 'success', options, error: null }))
      .catch((error) => active && setState({ status: 'error', options: [], error }));
    return () => {
      active = false;
    };
  }, []);
  return state;
}
