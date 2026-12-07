import { forwardRef } from 'react';

import { TextField } from './TextField.jsx';

/** Phone number field: tel keyboard and autofill, Latin digits written left-to-right. */
export const PhoneInput = forwardRef(function PhoneInput({ icon = 'call', ...props }, ref) {
  return <TextField ref={ref} icon={icon} type="tel" inputMode="tel" autoComplete="tel" valueDir="ltr" valueAlign="left" {...props} />;
});
