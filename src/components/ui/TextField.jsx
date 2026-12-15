import { forwardRef, useId } from 'react';

import { Icon } from '../../design-system/Icon.jsx';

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
