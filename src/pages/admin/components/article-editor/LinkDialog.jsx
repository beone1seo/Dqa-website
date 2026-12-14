import { useMemo, useState } from 'react';

import { Icon } from '../../../../design-system/Icon.jsx';
import { Button, Dialog, TextInput } from '../AdminUi.jsx';
import { linkKind } from './article-editor-utils.js';

const GROUP_LABELS = { pages: 'صفحات الموقع', services: 'الخدمات', articles: 'المقالات' };

/**
 * Link of the selected text: a page of the DQA website (picked from the live list of pages,
 * services and published articles, or any site path typed by hand) or an external website (http/
 * https only; opened in a new tab on the site). The form is keyed by the dialog's opening, so it
 * starts from the link being edited each time.
 */
export function LinkDialog(props) {
  if (!props.open) return null;
  return <LinkDialogContent key={props.initialHref} {...props} />;
}

function LinkDialogContent({ needsSelection, initialHref, targets, onClose, onApply }) {
  const initialKind = linkKind(initialHref);
  const [mode, setMode] = useState(initialKind === 'external' ? 'external' : 'internal');
  const [href, setHref] = useState(initialHref);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const matches = useMemo(() => {
    const term = search.trim();
    const list = targets.data ?? [];
    return (term ? list.filter((target) => target.label.includes(term) || target.path.includes(term)) : list).slice(0, 60);
  }, [search, targets.data]);

  if (needsSelection) {
    return (
      <Dialog open title="إضافة رابط" onClose={onClose} size="sm" footer={<Button onClick={onClose}>حسناً</Button>}>
        <p>حدد النص الذي تريد تحويله إلى رابط أولاً، أو ضع المؤشر داخل رابط موجود لتعديله.</p>
      </Dialog>
    );
  }

  const submit = (event) => {
    event?.preventDefault();
    const value = href.trim();
    const kind = linkKind(value);
    if (mode === 'internal' && kind !== 'internal') return setError('اختر صفحة من القائمة أو اكتب مساراً يبدأ بـ / مثل /services');
    if (mode === 'external' && kind !== 'external') return setError('اكتب رابطاً كاملاً يبدأ بـ https://');
    onApply(value);
  };

  return (
    <Dialog
      open
      title={initialHref ? 'تعديل الرابط' : 'إضافة رابط'}
      onClose={onClose}
      footer={
        <>
          {initialHref ? (
            <Button variant="danger" icon="link_off" onClick={() => onApply('')}>
              إزالة الرابط
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button icon="check" onClick={submit}>
            تطبيق
          </Button>
        </>
      }>
      <form className="adm-stack" onSubmit={submit} noValidate>
        <div className="adm-segmented" role="group" aria-label="نوع الرابط">
          {[
            ['internal', 'صفحة في موقع دقة'],
            ['external', 'موقع خارجي'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`adm-segmented__item${mode === value ? ' is-active' : ''}`}
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
                setError('');
                if (linkKind(href) !== value) setHref('');
              }}>
              {label}
            </button>
          ))}
        </div>

        {mode === 'internal' ? (
          <>
            <TextInput label="بحث في صفحات الموقع" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="اسم الصفحة أو الخدمة أو المقال" />
            <div className="adm-link-targets" role="listbox" aria-label="صفحات الموقع">
              {targets.status === 'loading' ? <p className="adm-muted">جارٍ تحميل الصفحات…</p> : null}
              {targets.status === 'error' ? <p className="adm-field__error">تعذر تحميل قائمة الصفحات، يمكنك كتابة المسار بنفسك.</p> : null}
              {targets.data && matches.length === 0 ? <p className="adm-muted">لا توجد صفحات مطابقة.</p> : null}
              {matches.map((target) => (
                <button
                  key={target.path}
                  type="button"
                  role="option"
                  aria-selected={href === target.path}
                  className={`adm-link-targets__item${href === target.path ? ' is-selected' : ''}`}
                  onClick={() => (setHref(target.path), setError(''))}>
                  <span>
                    <span className="adm-link-targets__group">{GROUP_LABELS[target.group]}</span>
                    {target.label}
                  </span>
                  <span className="adm-muted adm-table__ltr" dir="ltr">
                    {target.path}
                  </span>
                </button>
              ))}
            </div>
            <TextInput label="أو اكتب المسار" dir="ltr" value={href} onChange={(event) => (setHref(event.target.value), setError(''))} placeholder="/services" error={error} />
          </>
        ) : (
          <TextInput
            label="رابط الموقع الخارجي"
            dir="ltr"
            type="url"
            value={href}
            onChange={(event) => (setHref(event.target.value), setError(''))}
            placeholder="https://example.com/page"
            hint="يفتح في نافذة جديدة على الموقع."
            error={error}
            autoFocus
          />
        )}
        <p className="adm-muted">
          <Icon name="info" size={16} /> الرابط يُطبّق على النص المحدد.
        </p>
      </form>
    </Dialog>
  );
}
