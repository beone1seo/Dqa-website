import { Icon } from '../../../design-system/Icon.jsx';

export function OrDivider() {
  return (
    <div className="or-divider" aria-hidden="true">
      <span />
      <em className="text-caption">أو</em>
      <span />
    </div>
  );
}

/** Text-styled action in the orange link color. */
export function InlineLink({ label, onClick, disabled = false, icon }) {
  return (
    <button type="button" className="inline-link" onClick={onClick} disabled={disabled}>
      {icon && <Icon name={icon} size={16} className="inline-link__icon" />}
      <span>{label}</span>
    </button>
  );
}

export function FooterPrompt({ prompt, action, onClick }) {
  return (
    <p className="footer-prompt text-label">
      <span>{prompt}</span> <InlineLink label={action} onClick={onClick} />
    </p>
  );
}

export function FormAlert({ message, tone = 'error' }) {
  if (!message) return null;
  return (
    <div className={`form-alert form-alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={tone === 'error' ? 'error' : 'info'} size={18} />
      <span className="text-caption">{message}</span>
    </div>
  );
}

/** Optional single choice; clicking the selected chip clears it. */
export function ChoiceChips({ label, options, value, onChange, disabled = false }) {
  return (
    <fieldset className="choice-chips" disabled={disabled}>
      <legend className="dqa-field__label">
        {label} <span className="text-caption muted">(اختياري)</span>
      </legend>
      <div className="choice-chips__list" role="radiogroup">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`chip${selected ? ' is-selected' : ''}`}
              onClick={() => onChange(selected ? null : option.value)}>
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
