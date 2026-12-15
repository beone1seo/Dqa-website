/**
 * Form controls of the Admin Dashboard (docs/inputs.md, "Admin Dashboard"). The Dashboard has its
 * own compact field style (`adm-input`, styles/admin.css) instead of the website's TextField, but
 * its raw <input>, <textarea> and <select> elements live here, like every other input of the site:
 * Dashboard pages use these components (directly, or through AdminUi's TextInput / SelectInput /
 * Switch), never raw controls.
 *
 * Common props: `size` ('md' | 'sm'), `invalid` (red error state, sets aria-invalid), `className`
 * (added to the field classes). Every other prop, `ref` included, goes to the element.
 */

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
