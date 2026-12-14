/** Helpers of the "إدارة الآلة الحاسبة" editors (CalculatorEditors.jsx, AdvisorEditors.jsx). */

/** 0.015 -> "1.5" (percent shown in the form). */
export const toPercent = (rate) => (Number.isFinite(rate) ? String(Number((rate * 100).toFixed(6))) : '');

/** Moves entry `index` of a list by `delta` (returns a new list). */
export function moveItem(list, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
