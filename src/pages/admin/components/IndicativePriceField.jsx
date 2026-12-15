import { SelectInput, Switch } from './AdminUi.jsx';
import { formatPrice, usePriceOptions } from './indicative-price-utils.js';

/**
 * Picker of one price list item, grouped by section. The price itself is never typed here: the
 * amount, currency and description always come from "إدارة الأسعار".
 */
export function PricePicker({ label = 'السعر من قائمة الأسعار', value, onChange, error, options, status, hint, emptyLabel = 'اختر سعراً…', onlyAvailable = false }) {
  const sections = [...new Set(options.map((option) => option.section))];
  const selected = options.find((option) => option.id === value) ?? null;
  return (
    <div className="adm-stack adm-stack--tight">
      <SelectInput label={label} value={value ?? ''} error={error} hint={hint} onChange={(event) => onChange(event.target.value || null)} disabled={status === 'loading'}>
        <option value="">{status === 'loading' ? 'جارٍ تحميل الأسعار…' : emptyLabel}</option>
        {sections.map((section) => (
          <optgroup key={section} label={section}>
            {options
              .filter((option) => option.section === section)
              .map((option) => (
                <option key={option.id} value={option.id} disabled={onlyAvailable && !option.available && option.id !== value}>
                  {option.label} — {formatPrice(option)}
                  {option.available ? '' : ' (غير ظاهر للعملاء)'}
                </option>
              ))}
          </optgroup>
        ))}
      </SelectInput>
      {status === 'error' ? <p className="adm-alert">تعذر تحميل قائمة الأسعار</p> : null}
      {value && !selected && status === 'success' ? <p className="adm-alert">السعر المرتبط حُذف من قائمة الأسعار، فلن يظهر أي سعر. اختر سعراً آخر.</p> : null}
      {selected ? (
        <div className={`adm-price-preview${selected.available ? '' : ' is-unavailable'}`}>
          <strong>{formatPrice(selected)}</strong>
          <span>{selected.label}</span>
          {selected.note ? <span className="adm-muted">{selected.note}</span> : null}
          {!selected.available ? <span className="adm-price-preview__warn">مخفي أو قيمته صفر في صفحة الأسعار: لن يظهر للعملاء حتى يُفعَّل.</span> : null}
        </div>
      ) : null}
    </div>
  );
}

/** "السعر الاسترشادي" of a sub-service: off, or one price list item. */
export function IndicativePriceField({ value, onChange, error }) {
  const prices = usePriceOptions();
  const current = value ?? { enabled: false, itemId: null };
  return (
    <section className="adm-card adm-stack" aria-label="السعر الاسترشادي">
      <Switch
        checked={current.enabled}
        onChange={(enabled) => onChange({ ...current, enabled })}
        label="عرض السعر الاسترشادي"
        description="يظهر بجانب الخدمة الفرعية في الموقع والتطبيق، ويتحدث تلقائياً عند تعديل السعر في «إدارة الأسعار»."
      />
      {current.enabled ? <PricePicker value={current.itemId} onChange={(itemId) => onChange({ ...current, itemId })} error={error} options={prices.options} status={prices.status} /> : null}
    </section>
  );
}
