import { forwardRef, useId } from 'react';

import { Icon } from '../../design-system/Icon.jsx';

/**
 * Base input of the DQA website: every text-like input (text, email, password, phone, search,
 * textarea) is drawn by this component, so styles and states live in one place
 * (styles/inputs.css): normal, hover, focused (orange), error (red, wins over focus), disabled.
 *
 * Works with React Hook Form `register` (forwards ref, name, onChange, onBlur) and with plain
 * controlled `value` / `onChange`. Extra props go to the underlying <input> / <textarea>.
 *
 * @param {object} props
 * @param {string} [props.label]        Visible label (linked to the input).
 * @param {string} [props.icon]         Material Symbols name shown at the start (orange).
 * @param {string} [props.error]        Arabic error message; also sets aria-invalid.
 * @param {boolean} [props.disabled]
 * @param {'rtl'|'ltr'} [props.valueDir]   Direction of the typed value ('ltr' for Latin values).
 * @param {'right'|'left'} [props.valueAlign]
 * @param {boolean} [props.multiline]   Renders a <textarea> (see TextArea).
 * @param {import('react').ReactNode} [props.endAccessory]  Element at the end (e.g. password eye).
 * @param {import('react').ReactNode} [props.children]      Content between the field and the error.
 */
export const TextField = forwardRef(function TextField(
  {
    label,
    icon,
    error,
    disabled = false,
    valueDir = 'rtl',
    valueAlign = 'right',
    multiline = false,
    endAccessory,
    children,
    className = '',
    ...inputProps
  },
  ref,
) {
  const id = useId();
  const errorId = `${id}-error`;
  const Control = multiline ? 'textarea' : 'input';
  const stateClass = `${multiline ? ' dqa-field__control--multiline' : ''}${error ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''}`;

  return (
    <div className={`dqa-field ${className}`}>
      {label && (
        <label className="dqa-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className={`dqa-field__control${stateClass}`}>
        {icon && <Icon name={icon} size={18} className="dqa-field__icon" />}
        <Control
          ref={ref}
          id={id}
          className="dqa-field__input"
          dir={valueDir}
          style={{ textAlign: valueAlign }}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
        {endAccessory}
      </div>
      {children}
      {error && (
        <p id={errorId} className="dqa-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
