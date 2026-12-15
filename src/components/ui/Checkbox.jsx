import { forwardRef, useId } from 'react';

import { Icon } from '../../design-system/Icon.jsx';

export const Checkbox = forwardRef(function Checkbox({ children, error, disabled = false, className = '', ...inputProps }, ref) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={`dqa-checkbox${error ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''} ${className}`}>
      <div className="dqa-checkbox__row">
        <span className="dqa-checkbox__box">
          <input
            ref={ref}
            id={id}
            type="checkbox"
            className="dqa-checkbox__input"
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            {...inputProps}
          />
          <Icon name="check" size={16} className="dqa-checkbox__mark" />
        </span>
        <label className="dqa-checkbox__label" htmlFor={id}>
          {children}
        </label>
      </div>
      {error && (
        <p id={errorId} className="dqa-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
