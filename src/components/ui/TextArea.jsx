import { forwardRef } from 'react';

import { TextField } from './TextField.jsx';

/** Multi-line text field; same label, states and error handling as TextField. */
export const TextArea = forwardRef(function TextArea({ rows = 4, ...props }, ref) {
  return <TextField ref={ref} multiline rows={rows} {...props} />;
});
