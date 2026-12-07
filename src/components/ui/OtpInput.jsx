import { useRef, useState } from 'react';

import { toAsciiDigits } from '../../utils/digits.js';

/**
 * One-time-code input drawn as `length` boxes. One real <input autocomplete="one-time-code">
 * handles typing, paste and browser / OS autofill. Codes read left-to-right. Controlled: the
 * parent owns `value` (digits only). Focused box: orange; error: red (styles/inputs.css).
 *
 * @param {{ value: string, onChange: (digits: string) => void, onComplete?: (digits: string) => void,
 *   length?: number, error?: boolean, disabled?: boolean, autoFocus?: boolean, label?: string }} props
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  error = false,
  disabled = false,
  autoFocus = true,
  label = `رمز التحقق المكون من ${length} أرقام`,
}) {
  const inputRef = useRef(null);
  // Which box looks active is purely visual, so it is local UI state (not form state).
  const [focused, setFocused] = useState(false);

  const handleChange = (event) => {
    const digits = toAsciiDigits(event.target.value).replace(/\D/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  return (
    <div className={`otp${error ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''}`} dir="ltr" onClick={() => inputRef.current?.focus()}>
      {Array.from({ length }, (_, i) => {
        const active = focused && (i === value.length || (i === length - 1 && value.length === length));
        return (
          <span key={i} className={`otp__box${value[i] ? ' is-filled' : ''}${active ? ' is-active' : ''}`} aria-hidden="true">
            {value[i] ?? ''}
          </span>
        );
      })}
      <input
        ref={inputRef}
        className="otp__input"
        value={value}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={length}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={error || undefined}
        aria-label={label}
      />
    </div>
  );
}
