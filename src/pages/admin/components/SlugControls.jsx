import { useEffect, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Button, Chip, Dialog, TextInput } from './AdminUi.jsx';
import { normalizeSlug, SLUG_PATTERN } from './slug-utils.js';

/**
 * The address field of a service or a page: the slug with the address it produces, and a live
 * availability check against the backend (format, words reserved for fixed routes, slugs already
 * used; an old address being taken over is flagged). The check is advisory: saving validates again.
 *
 * @param {{ kind: 'service' | 'page', value: string, onChange: (value: string) => void, exclude?: string,
 *   prefix: string, current?: string, label?: string, hint?: string, error?: string, required?: boolean }} props
 */
export function SlugField({ kind, value, onChange, exclude, prefix, current, label = 'المعرّف في الرابط (slug)', hint, error, required = false }) {
  const [check, setCheck] = useState({ slug: '', state: 'idle', reason: null, replacesRedirect: false });
  const slug = normalizeSlug(value);
  const unchanged = Boolean(current) && slug === current;

  useEffect(() => {
    if (!slug || unchanged || !SLUG_PATTERN.test(slug)) return undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      adminApi
        .checkSlug(kind, slug, exclude)
        .then((result) => {
          if (!cancelled) setCheck({ slug, state: result.available ? 'available' : 'taken', reason: result.reason, replacesRedirect: result.replacesRedirect });
        })
        .catch(() => {
          if (!cancelled) setCheck({ slug, state: 'idle', reason: null, replacesRedirect: false });
        });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [kind, slug, exclude, unchanged]);

  const formatError = slug && !SLUG_PATTERN.test(slug) ? 'حروف إنجليزية صغيرة وأرقام وشرطات فقط' : null;
  const known = check.slug === slug ? check : null;
  const shownError = error || formatError || (known?.state === 'taken' ? known.reason : null);

  return (
    <div className="adm-stack adm-stack--sm">
      <TextInput
        label={label}
        required={required}
        dir="ltr"
        placeholder="company-formation"
        hint={hint}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        error={shownError}
        maxLength={80}
      />
      <span className="adm-row adm-row--wrap">
        <span className="adm-muted" dir="ltr">
          {prefix}
          <strong>{slug || '…'}</strong>
        </span>
        {!shownError && known?.state === 'available' && !unchanged ? (
          <Chip tone="success" icon="check_circle">
            متاح
          </Chip>
        ) : null}
        {!shownError && known?.replacesRedirect && !unchanged ? (
          <Chip tone="orange" icon="alt_route" title="كان هذا الرابط عنواناً قديماً لعنصر آخر، وسيفتح الآن هذا العنصر بدلاً من التحويل.">
            يحل محل رابط قديم
          </Chip>
        ) : null}
      </span>
    </div>
  );
}

/**
 * Confirmation before an existing address changes. The old address keeps working (it redirects to
 * the new one), but links shared outside the site and search results take time to update.
 *
 * @param {{ open: boolean, oldPath: string, newPath: string, onCancel: () => void, onConfirm: () => void, busy?: boolean }} props
 */
export function SlugChangeDialog({ open, oldPath, newPath, onCancel, onConfirm, busy = false }) {
  return (
    <Dialog
      open={open}
      title="تغيير رابط الصفحة؟"
      description="سيتغير عنوان هذه الصفحة على الموقع. الرابط القديم سيظل يعمل ويحوّل الزوار تلقائياً إلى الرابط الجديد."
      onClose={onCancel}
      busy={busy}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            إلغاء
          </Button>
          <Button icon="alt_route" busy={busy} onClick={onConfirm}>
            تأكيد تغيير الرابط
          </Button>
        </>
      }>
      <div className="adm-stack adm-stack--sm">
        <span className="adm-muted">الرابط الحالي</span>
        <code dir="ltr">{oldPath}</code>
        <span className="adm-muted">الرابط الجديد</span>
        <code dir="ltr">{newPath}</code>
        <p className="adm-muted">
          يُنصح بتحديث الروابط المنشورة خارج الموقع (وسائل التواصل، الرسائل) إلى الرابط الجديد. الإشعارات والروابط الداخلية تتبع الصفحة تلقائياً.
        </p>
      </div>
    </Dialog>
  );
}
