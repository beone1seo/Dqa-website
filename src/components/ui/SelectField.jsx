import { forwardRef, useId } from 'react';

import { Icon } from '../../design-system/Icon.jsx';

/**
 * Native <select> drawn with the shared field styles (styles/inputs.css): same label, orange focus
 * border, red error state and disabled look as TextField. Works with React Hook Form `register`
 * (forwards ref, name, onChange, onBlur) or plain `value` / `onChange`.
 *
 * @param {object} props
 * @param {string} [props.label]
 * @param {{ value: string, label: string }[]} props.options
 * @param {string} [props.error]
 * @param {boolean} [props.disabled]
 */
export const SelectField = forwardRef(function SelectField({ label, options, error, disabled = false, className = '', ...selectProps }, ref) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={`dqa-field ${className}`}>
      {label && (
        <label className="dqa-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className={`dqa-field__control dqa-select${error ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''}`}>
        <select
          ref={ref}
          id={id}
          className="dqa-field__input"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...selectProps}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon name="expand_more" size={20} className="dqa-select__arrow" />
      </div>
      {error && (
        <p id={errorId} className="dqa-field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
