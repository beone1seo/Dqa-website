import { Icon } from '../../design-system/Icon.jsx';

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
