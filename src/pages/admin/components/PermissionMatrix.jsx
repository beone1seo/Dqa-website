import { Checkbox } from '../../../components/ui/Checkbox.jsx';

/**
 * Page x action permission matrix ("إدارة المسؤولين والصلاحيات"). Only the actions that exist on a
 * page are offered (catalog from GET /api/admin/access/me). Any action implies "مشاهدة" (the
 * backend normalizes the same way). `limit`: what the current administrator may grant (delegated
 * administrators grant only their own permissions); other boxes are disabled.
 *
 * @param {{ catalog: { pages: { key: string, label: string, actions: string[] }[], actions: { key: string, label: string }[] }, value: Record<string, string[]>, onChange?: (next: Record<string, string[]>) => void, limit?: Record<string, string[]> | null, readOnly?: boolean }} props
 */
export function PermissionMatrix({ catalog, value, onChange, limit = null, readOnly = false }) {
  const labels = Object.fromEntries(catalog.actions.map((action) => [action.key, action.label]));
  const allowed = (page, action) => !limit || Boolean(limit[page]?.includes(action));

  const toggle = (page, action, checked) => {
    const current = new Set(value[page] ?? []);
    if (checked) {
      current.add(action);
      current.add('view');
    } else if (action === 'view') {
      current.clear();
    } else {
      current.delete(action);
    }
    const next = { ...value };
    const order = catalog.pages.find((item) => item.key === page)?.actions ?? [];
    const actions = order.filter((key) => current.has(key));
    if (actions.length) next[page] = actions;
    else delete next[page];
    onChange?.(next);
  };

  return (
    <div className="adm-perm" role="group" aria-label="الصلاحيات">
      {catalog.pages.map((page) => (
        <fieldset key={page.key} className="adm-perm__row">
          <legend className="adm-perm__page">{page.label}</legend>
          <div className="adm-perm__actions">
            {page.actions.map((action) => (
              <Checkbox
                key={action}
                checked={Boolean(value[page.key]?.includes(action))}
                disabled={readOnly || !allowed(page.key, action)}
                onChange={(event) => toggle(page.key, action, event.target.checked)}>
                {labels[action] ?? action}
              </Checkbox>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** Short readable summary of a permission map ("3 صفحات: الخدمات، ..."). */
export function PermissionSummary({ catalog, value }) {
  const pages = catalog.pages.filter((page) => value?.[page.key]?.length);
  if (!pages.length) return <span className="adm-muted">بدون صلاحيات</span>;
  return (
    <span className="adm-perm__summary">
      {pages.map((page) => (
        <span key={page.key} className="adm-perm__tag" title={(value[page.key] ?? []).map((key) => catalog.actions.find((action) => action.key === key)?.label ?? key).join('، ')}>
          {page.label}
        </span>
      ))}
    </span>
  );
}
