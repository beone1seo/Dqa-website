import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

import { Skeleton, SkeletonGroup, SkeletonText } from '../../../components/shared/Skeleton.jsx';
import { AdminInput, AdminSelect, AdminSwitchInput, AdminTextArea } from '../../../components/ui/AdminFields.jsx';
import { Icon } from '../../../design-system/Icon.jsx';

/**
 * Small, dependency-free building blocks of the Admin Dashboard: dialog, form fields, switches,
 * states and toasts. Styles: styles/admin.css (adm-*).
 */

export function Dialog({ open, title, description, onClose, children, footer, size = 'md', busy = false }) {
  const titleId = useId();
  const panelRef = useRef(null);
  // The latest onClose / busy, read by the listeners below. Callers usually pass a new onClose on
  // every render (an inline arrow); the open effect must not depend on it, or each keystroke in a
  // field would re-run it: focus jumped back to the dialog's first control (the X button), so the
  // next characters were lost and Space/Enter closed the dialog, clearing what was typed.
  const latest = useRef({ onClose, busy });
  useEffect(() => {
    latest.current = { onClose, busy };
  });

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const onKey = (event) => {
      if (event.key === 'Escape' && !latest.current.busy) latest.current.onClose();
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Initial focus, once per opening: the marked field, else the first field of the body, else the
    // first control (the close button comes first in the markup, so it is only the last resort).
    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      const target =
        panel?.querySelector('[data-autofocus]') ??
        panel?.querySelector('.adm-dialog__body input:not([disabled]), .adm-dialog__body textarea:not([disabled]), .adm-dialog__body select:not([disabled])') ??
        panel?.querySelector('input, textarea, select, button');
      target?.focus();
    }, 0);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      window.clearTimeout(focusTimer);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="adm adm-dialog-root" dir="rtl" lang="ar">
      <div className="adm-dialog__scrim" onClick={busy ? undefined : onClose} aria-hidden="true" />
      <div ref={panelRef} className={`adm-dialog adm-dialog--${size}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="adm-dialog__head">
          <div>
            <h2 id={titleId} className="adm-dialog__title">{title}</h2>
            {description ? <p className="adm-dialog__desc">{description}</p> : null}
          </div>
          <button type="button" className="adm-icon-btn" aria-label="إغلاق" onClick={onClose} disabled={busy}>
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="adm-dialog__body">{children}</div>
        {footer ? <div className="adm-dialog__foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

export function Field({ label, hint, error, children, htmlFor, required = false }) {
  return (
    <div className={`adm-field${error ? ' has-error' : ''}`}>
      {label ? (
        <label className="adm-field__label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="adm-required" aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="adm-field__error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="adm-field__hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ label, hint, error, required, id, multiline = false, rows = 3, ...props }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={inputId} required={required}>
      {multiline ? (
        <AdminTextArea id={inputId} rows={rows} invalid={Boolean(error)} {...props} />
      ) : (
        <AdminInput id={inputId} invalid={Boolean(error)} {...props} />
      )}
    </Field>
  );
}

export function SelectInput({ label, hint, error, id, children, ...props }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={inputId}>
      <AdminSelect id={inputId} invalid={Boolean(error)} {...props}>
        {children}
      </AdminSelect>
    </Field>
  );
}

export function Switch({ checked, onChange, label, description, disabled = false }) {
  const id = useId();
  return (
    <label className={`adm-switch${disabled ? ' is-disabled' : ''}`} htmlFor={id}>
      <AdminSwitchInput id={id} checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="adm-switch__track" aria-hidden="true">
        <span className="adm-switch__thumb" />
      </span>
      <span className="adm-switch__copy">
        <span className="adm-switch__label">{label}</span>
        {description ? <span className="adm-switch__desc">{description}</span> : null}
      </span>
    </label>
  );
}

export function Button({ variant = 'primary', icon, children, busy = false, className = '', ...props }) {
  return (
    <button type="button" {...props} className={`adm-btn adm-btn--${variant} ${className}`} disabled={busy || props.disabled} aria-busy={busy || undefined}>
      {busy ? <span className="adm-spinner adm-spinner--sm" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, variant = 'ghost', ...props }) {
  return (
    <button type="button" className={`adm-icon-btn adm-icon-btn--${variant}`} aria-label={label} title={label} {...props}>
      <Icon name={icon} size={19} />
    </button>
  );
}

export function Chip({ tone = 'neutral', icon, children, title }) {
  return (
    <span className={`adm-chip adm-chip--${tone}`} title={title}>
      {icon ? <Icon name={icon} size={14} /> : null}
      {children}
    </span>
  );
}

/*
 * Content-shaped first-load placeholders of the dashboard (shared Skeleton primitives). Pages keep
 * showing loaded data while refreshing (`is-loading`), so these only stand in for data never loaded.
 */

/** Figures row (Overview): .adm-stats grid of stat cards (icon, label, value, note). */
export function StatsSkeleton({ count = 4, label = 'جارٍ تحميل الأرقام' }) {
  return (
    <SkeletonGroup label={label} className="adm-stats">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="adm-stat">
          <Skeleton width={44} height={44} radius={12} />
          <div className="adm-stat__copy" style={{ flex: 1 }}>
            <SkeletonText lineHeight={20} width="60%" />
            <SkeletonText lineHeight={33} width="35%" />
            <SkeletonText lineHeight={18} width="80%" />
          </div>
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Table with its real column headers and placeholder rows. `columns`: header labels ('' = no label). */
export function TableSkeleton({ columns, rows = 6, label = 'جارٍ تحميل البيانات' }) {
  return (
    <SkeletonGroup label={label} className="adm-card adm-card--flush">
      <div className="adm-table-wrap">
        <table className="adm-table adm-table--cards" aria-hidden="true">
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={index} scope="col">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, row) => (
              <tr key={row}>
                {columns.map((column, index) => (
                  <td key={index} data-label={index > 0 && column ? column : undefined}>
                    <SkeletonText lineHeight={20} width={index === 0 ? '80%' : `${45 + ((row + index) % 4) * 10}%`} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SkeletonGroup>
  );
}

/** Tree / list rows (services tree, page lists): toggle, icon, title and meta line. */
export function RowsSkeleton({ rows = 6, label = 'جارٍ التحميل' }) {
  return (
    <SkeletonGroup label={label} className="adm-card adm-card--flush">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="adm-node">
          <Skeleton width={28} height={28} radius={8} />
          <Skeleton width={36} height={36} radius={10} />
          <div className="adm-node__copy">
            <SkeletonText lineHeight={22} width={`${40 + (index % 3) * 15}%`} />
            <SkeletonText lineHeight={18} width="30%" />
          </div>
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Stacked content cards (question lists, editors): title line and a few text lines each. */
export function CardsSkeleton({ count = 3, lines = 3, label = 'جارٍ التحميل', className = 'adm-stack' }) {
  return (
    <SkeletonGroup label={label} className={className}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="adm-card">
          <SkeletonText lineHeight={24} width="45%" />
          <SkeletonText lineHeight={22} lines={lines} lastWidth="55%" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Dialog details (user, campaign): chips row, then label / value pairs. */
export function DetailsSkeleton({ rows = 5, label = 'جارٍ التحميل' }) {
  return (
    <SkeletonGroup label={label} className="adm-stack">
      <div className="adm-row adm-row--wrap">
        <Skeleton width={84} height={26} radius={999} />
        <Skeleton width={64} height={26} radius={999} />
      </div>
      <div className="adm-details">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index}>
            <SkeletonText lineHeight={18} width="25%" />
            <SkeletonText lineHeight={22} width={`${50 + (index % 3) * 15}%`} />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

/** Spinner: kept only for short in-dialog checks (e.g. a deletion's impact), not for page data. */
export function LoadingState({ label = 'جارٍ التحميل…' }) {
  return (
    <div className="adm-state" role="status" aria-live="polite">
      <span className="adm-spinner" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="adm-state adm-state--error" role="alert">
      <Icon name="error" size={26} />
      <p>{error?.message || 'تعذر تحميل البيانات'}</p>
      {onRetry ? (
        <Button variant="secondary" icon="refresh" onClick={onRetry}>
          إعادة المحاولة
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({ icon = 'folder_open', title, text, action }) {
  return (
    <div className="adm-state">
      <Icon name={icon} size={30} />
      <p className="adm-state__title">{title}</p>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  );
}

