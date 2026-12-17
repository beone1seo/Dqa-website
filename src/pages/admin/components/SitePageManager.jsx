import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { invalidateSitePage } from '../../../features/content-pages/site-pages-store.js';
import { Button, CardsSkeleton, Chip, Dialog, ErrorState } from './AdminUi.jsx';
import { apiFieldErrors, formatDate } from './admin-format.js';
import { newSection, SECTION_LABELS } from './content-page-model.js';
import { SitePageEditor, SitePagePreview, toSitePayload } from './SitePageEditor.jsx';

const TABS = [
  { id: 'content', label: 'المحتوى', icon: 'edit_note' },
  { id: 'preview', label: 'معاينة', icon: 'visibility' },
];

const snapshot = (content) => JSON.stringify(content);

/**
 * Editor of one fixed website page ("إدارة الصفحات"): its header and extra sections, saved as a
 * draft and published like the content pages. Only this page's record is read and written.
 */
export function SitePageManager({ pageKey, toast, onDirtyChange, onListChanged }) {
  const [detail, setDetail] = useState({ status: 'loading', page: null, config: null, error: null });
  const [content, setContent] = useState(null);
  const [baseline, setBaseline] = useState('');
  const [errors, setErrors] = useState({});
  const [open, setOpen] = useState(() => new Set());
  const [tab, setTab] = useState('content');
  const [busy, setBusy] = useState(null); // 'save' | 'publish' | 'discard'
  const [confirm, setConfirm] = useState(null); // { kind: 'delete', index } | { kind: 'discard' } | { kind: 'publish' }

  const page = detail.page;
  const config = detail.config;
  const dirty = content !== null && snapshot(content) !== baseline;
  const hasChanges = dirty || page?.hasUnpublishedChanges;

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const applyPage = useCallback((next, nextConfig) => {
    setDetail((d) => ({ status: 'success', page: next, config: nextConfig ?? d.config, error: null }));
    setContent(next.draft);
    setBaseline(snapshot(next.draft));
    setErrors({});
  }, []);

  // State is set only when the request settles (the component is keyed by page: it starts loading).
  const load = useCallback(() => {
    adminApi
      .sitePage(pageKey)
      .then((data) => {
        applyPage(data.page, data.config);
        setOpen(new Set());
      })
      .catch((error) => setDetail({ status: 'error', page: null, config: null, error }));
  }, [pageKey, applyPage]);
  useEffect(load, [load]);

  // Leaving the browser tab with unsaved changes asks for confirmation.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const failed = (error, fallback) => {
    const fields = apiFieldErrors(error);
    if (Object.keys(fields).length) {
      setErrors(fields);
      const withErrors = new Set(open);
      for (const key of Object.keys(fields)) {
        const match = /^content\.sections\.(\d+)\./.exec(key);
        const section = match ? content?.sections[Number(match[1])] : null;
        if (section) withErrors.add(section.id);
      }
      setOpen(withErrors);
      setTab('content');
      toast.error('راجع الحقول المظللة باللون الأحمر');
      return;
    }
    toast.error(error?.message || fallback);
  };

  const saveDraft = async () => {
    if (!dirty) return page;
    const result = await adminApi.saveSiteDraft(page.key, page.draftRevision, toSitePayload(content));
    applyPage(result.page);
    onListChanged?.();
    return result.page;
  };

  const onSave = async () => {
    setBusy('save');
    try {
      await saveDraft();
      toast.success(`تم حفظ مسودة «${page.label}». لن تظهر للزوار قبل النشر.`);
    } catch (error) {
      failed(error, 'تعذر حفظ المسودة');
    } finally {
      setBusy(null);
    }
  };

  const onPublish = async () => {
    setConfirm(null);
    setBusy('publish');
    try {
      const saved = await saveDraft();
      const result = await adminApi.publishSitePage(saved.key, saved.draftRevision);
      applyPage(result.page);
      invalidateSitePage(saved.key);
      onListChanged?.();
      toast.success(`تم نشر «${saved.label}» على الموقع`);
    } catch (error) {
      failed(error, 'تعذر نشر الصفحة');
    } finally {
      setBusy(null);
    }
  };

  const onDiscard = async () => {
    setConfirm(null);
    setBusy('discard');
    try {
      if (page.hasUnpublishedChanges) {
        const result = await adminApi.discardSiteDraft(page.key, page.draftRevision);
        applyPage(result.page);
        onListChanged?.();
      } else {
        setContent(page.draft);
        setErrors({});
      }
      toast.success('تم الرجوع إلى النسخة المنشورة');
    } catch (error) {
      failed(error, 'تعذر التراجع عن التعديلات');
    } finally {
      setBusy(null);
    }
  };

  const toggle = (id) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const addSection = (type) => {
    const section = newSection(type, false);
    setContent((c) => ({ ...c, sections: [...c.sections, section] }));
    setOpen((current) => new Set(current).add(section.id));
  };

  if (detail.status === 'error') {
    return (
      <ErrorState
        error={detail.error}
        onRetry={() => {
          setDetail({ status: 'loading', page: null, config: null, error: null });
          load();
        }}
      />
    );
  }
  if (!page || !content || page.key !== pageKey) return <CardsSkeleton count={3} lines={4} label="جارٍ تحميل المحتوى" />;

  const deleting = confirm?.kind === 'delete' ? content.sections[confirm.index] : null;

  return (
    <>
      <div className="adm-card adm-cms-bar">
        <div className="adm-cms-bar__status">
          <span className="adm-row adm-row--wrap">
            <span className="adm-muted">تعديل صفحة:</span>
            <strong>{page.label}</strong>
            <span className="adm-seo-pages__path" dir="ltr">
              {page.path}
            </span>
            {dirty ? <Chip tone="orange" icon="edit">تعديلات غير محفوظة</Chip> : null}
            {!dirty && page.hasUnpublishedChanges ? <Chip tone="orange" icon="schedule">مسودة غير منشورة</Chip> : null}
            {!hasChanges ? <Chip tone="success" icon="check_circle">مطابقة للمنشور</Chip> : null}
            {page.signedInOnly ? <Chip tone="muted" icon="lock">للمستخدمين المسجلين</Chip> : null}
          </span>
          <span className="adm-muted">{page.description}</span>
          <span className="adm-muted">
            {page.publishedAt ? `آخر نشر: ${formatDate(page.publishedAt, true)}${page.publishedBy ? ` — ${page.publishedBy}` : ''}` : 'لم تُنشر بعد'}
            {page.draftUpdatedAt ? ` · آخر حفظ للمسودة: ${formatDate(page.draftUpdatedAt, true)}${page.draftUpdatedBy ? ` — ${page.draftUpdatedBy}` : ''}` : ''}
          </span>
        </div>
        <div className="adm-row adm-row--wrap">
          <a title={`فتح صفحة «${page.label}» على الموقع في نافذة جديدة`} className="adm-btn adm-btn--ghost" href={page.path} target="_blank" rel="noopener noreferrer">
            <Icon name="open_in_new" size={18} />
            الصفحة المنشورة
          </a>
          <Button variant="ghost" icon="undo" onClick={() => setConfirm({ kind: 'discard' })} disabled={!hasChanges || !page.published || Boolean(busy)} busy={busy === 'discard'}>
            تجاهل التعديلات
          </Button>
          <Button variant="secondary" icon="save" onClick={onSave} disabled={!dirty || Boolean(busy)} busy={busy === 'save'}>
            حفظ المسودة
          </Button>
          <Button icon="publish" onClick={() => setConfirm({ kind: 'publish' })} disabled={!hasChanges || Boolean(busy)} busy={busy === 'publish'}>
            نشر
          </Button>
        </div>
      </div>

      <div className="adm-segmented" role="tablist" aria-label="أقسام المحرر">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`adm-segmented__item${tab === item.id ? ' is-active' : ''}`}
            onClick={() => setTab(item.id)}>
            <Icon name={item.icon} size={16} />
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'content' ? (
        <SitePageEditor
          page={page}
          content={content}
          onChange={setContent}
          errors={errors}
          config={config}
          open={open}
          onToggle={toggle}
          onAddSection={addSection}
          onDeleteSection={(index) => setConfirm({ kind: 'delete', index })}
        />
      ) : (
        <div className="adm-stack">
          <p className="adm-muted">معاينة المسودة الحالية (قبل الحفظ والنشر). على الموقع تظهر الواجهة بتصميم الصفحة نفسها، والأقسام الإضافية أسفل محتواها.</p>
          <SitePagePreview content={toSitePayload(content)} />
        </div>
      )}

      <Dialog
        open={confirm?.kind === 'delete'}
        title="حذف القسم؟"
        description={
          deleting
            ? `سيُحذف "${deleting.title?.trim() || SECTION_LABELS[deleting.type]?.label || 'القسم'}" من المسودة. يمكنك التراجع قبل النشر بـ "تجاهل التعديلات".`
            : ''
        }
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              إلغاء
            </Button>
            <Button
              variant="danger"
              icon="delete"
              onClick={() => {
                const index = confirm.index;
                setConfirm(null);
                setContent((c) => ({ ...c, sections: c.sections.filter((_, i) => i !== index) }));
              }}>
              حذف
            </Button>
          </>
        }
      />

      <Dialog
        open={confirm?.kind === 'discard'}
        title="تجاهل التعديلات؟"
        description={`ستعود «${page.label}» في المحرر إلى النسخة المنشورة، وتُحذف كل التعديلات غير المنشورة.`}
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              إلغاء
            </Button>
            <Button variant="danger" icon="undo" onClick={onDiscard}>
              تجاهل التعديلات
            </Button>
          </>
        }
      />

      <Dialog
        open={confirm?.kind === 'publish'}
        title={`نشر ${page.label}؟`}
        description={`ستظهر التعديلات فوراً لزوار صفحة ${page.path} على الموقع. لا تتأثر أي صفحة أخرى.`}
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              إلغاء
            </Button>
            <Button icon="publish" onClick={onPublish}>
              نشر
            </Button>
          </>
        }
      />
    </>
  );
}
