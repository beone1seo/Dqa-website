import { Icon } from '../../design-system/Icon.jsx';
import { priceText } from './price-text.js';

const INDICATIVE_PRICE_DISCLAIMER = 'سعر تقريبي للاسترشاد، وقد يختلف السعر النهائي حسب تفاصيل حالتك.';

/**
 * "السعر الاسترشادي" as the backend returned it (amount, currency, period, label, note), read live
 * from "أسعارنا". Nothing is rendered without a real price: no placeholder, no zero, no fallback.
 *
 * @param {{ price?: { amount: number, currency: string, period?: string, label?: string, note?: string } | null, variant?: 'card' | 'panel', showLabel?: boolean }} props
 */
export function IndicativePrice({ price, variant = 'card', showLabel = false }) {
  if (!price || !(Number(price.amount) > 0)) return null;
  const amount = Number(price.amount).toLocaleString('ar-EG');
  return (
    <div className={`indicative-price indicative-price--${variant}`}>
      <span className="indicative-price__title">
        <Icon name="sell" size={16} />
        السعر الاسترشادي
      </span>
      <span className="indicative-price__value">
        <strong>{amount}</strong> {price.currency}
        {price.period ? <span className="indicative-price__period"> / {price.period}</span> : null}
      </span>
      {showLabel && price.label ? <span className="indicative-price__label">{price.label}</span> : null}
      {variant === 'panel' && price.note ? <span className="indicative-price__note">{price.note}</span> : null}
      <span className="indicative-price__disclaimer">{INDICATIVE_PRICE_DISCLAIMER}</span>
    </div>
  );
}


/**
 * Price of one chosen questionnaire answer (backend-resolved from "أسعارنا"). Labelled "سعر هذا
 * الاختيار" so it is never mistaken for the service's overall "السعر الاسترشادي".
 *
 * @param {{ price?: { amount: number, currency: string, period?: string, label?: string } | null }} props
 */
export function AnswerPrice({ price }) {
  if (!price || !(Number(price.amount) > 0)) return null;
  return (
    <span className="answer-price">
      <span className="answer-price__title">
        <Icon name="sell" size={14} />
        سعر هذا الاختيار
      </span>
      <span className="answer-price__value">{priceText(price)}</span>
      {price.label ? <span className="answer-price__label">{price.label}</span> : null}
    </span>
  );
}
