import { forwardRef, useState } from 'react';

import { Icon } from '../../design-system/Icon.jsx';
import { TextField } from './TextField.jsx';

/**
 * The single password field of the website (registration, login, reset, future change password).
 * Design reference 5: eye toggle inside the field (left in RTL), icon at the start.
 * Each instance has its own visibility state; toggling only switches the input type, so the
 * typed value is never lost.
 */
export const PasswordInput = forwardRef(function PasswordInput(
  { icon = 'lock', autoComplete = 'current-password', disabled = false, children, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      ref={ref}
      {...props}
      icon={icon}
      disabled={disabled}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      valueDir="ltr"
      valueAlign="right"
      endAccessory={
        <button
          type="button"
          className="dqa-field__toggle"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={visible ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          aria-pressed={visible}>
          <Icon name={visible ? 'visibility' : 'visibility_off'} size={20} />
        </button>
      }>
      {children}
    </TextField>
  );
});
