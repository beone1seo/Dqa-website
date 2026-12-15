
const fieldClass = (base, size, className) => [base, size === 'sm' ? 'adm-input--sm' : '', className].filter(Boolean).join(' ');

/** Single-line Dashboard field (text, search, url, number…). */
export function AdminInput({ size = 'md', invalid = false, className = '', ...props }) {
  return <input className={fieldClass('adm-input', size, className)} aria-invalid={invalid || undefined} {...props} />;
}

/** Multi-line Dashboard field. */
export function AdminTextArea({ size = 'md', invalid = false, className = '', rows = 3, ...props }) {
  return <textarea className={fieldClass('adm-input adm-input--area', size, className)} rows={rows} aria-invalid={invalid || undefined} {...props} />;
}

/** Dashboard choice list; the options are the children. */
export function AdminSelect({ size = 'md', invalid = false, className = '', children, ...props }) {
  return (
    <select className={fieldClass('adm-input adm-select', size, className)} aria-invalid={invalid || undefined} {...props}>
      {children}
    </select>
  );
}

/** The checkbox of a Dashboard switch (drawn by .adm-switch around it). */
export function AdminSwitchInput(props) {
  return <input type="checkbox" role="switch" {...props} />;
}

/** Hidden file chooser opened by a button of the caller (`ref` + `ref.current.click()`). */
export function AdminFileInput(props) {
  return <input type="file" hidden {...props} />;
}
