import { forwardRef } from 'react';

import { TextField } from './TextField.jsx';

/** Search field (search keyboard key, browser clear button). Give it an `aria-label` when there is no label. */
export const SearchInput = forwardRef(function SearchInput({ icon = 'search', ...props }, ref) {
  return <TextField ref={ref} icon={icon} type="search" inputMode="search" enterKeyHint="search" autoComplete="off" role="searchbox" {...props} />;
});
