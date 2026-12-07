import { Icon } from '../../design-system/Icon.jsx';

/**
 * DQA button. Variants: "strong" (navy primary action of the auth screens) and "secondary"
 * (outlined, e.g. guest access). `loading` shows a spinner and blocks repeated submissions.
 */
export function Button({ label, variant = 'strong', loading = false, disabled = false, icon, trailingIcon, type = 'button', onClick }) {
  return (
    <button
      type={type}
      className={`dqa-button dqa-button--${variant}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={onClick}>
      {loading ? (
        <span className="dqa-spinner" aria-label="جارٍ التحميل" />
      ) : (
        <>
          {icon && <Icon name={icon} size={18} className="dqa-button__icon" />}
          <span>{label}</span>
          {trailingIcon && <Icon name={trailingIcon} size={18} className="dqa-button__icon" />}
        </>
      )}
    </button>
  );
}
