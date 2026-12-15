import { Icon } from '../../design-system/Icon.jsx';
import { priceText } from './price-text.js';

const INDICATIVE_PRICE_DISCLAIMER = 'سعر تقريبي للاسترشاد، وقد يختلف السعر النهائي حسب تفاصيل حالتك.';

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
