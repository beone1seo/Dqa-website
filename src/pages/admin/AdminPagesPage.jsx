import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { invalidateContentPage } from '../../features/content-pages/content-pages-store.js';
import { SEO_PAGES } from '../../features/seo/seo-pages.js';
import { invalidateSeo } from '../../features/seo/seo-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { AboutSections } from '../about/AboutPage.jsx';
import { LegalSections } from '../legal/components/LegalSections.jsx';
import { LEGAL_PAGE_DESIGN } from '../legal/legalPageContent.js';
import { SeoEditor } from './AdminSeoPage.jsx';
import { ContentPageEditor } from './components/ContentPageEditor.jsx';
import { newSection, SECTION_LABELS, toPayload } from './components/content-page-model.js';
import { apiFieldErrors, Button, CardsSkeleton, Chip, Dialog, ErrorState, formatDate, RowsSkeleton, Switch, useToast } from './components/AdminUi.jsx';

/**
 * "إدارة الصفحات": the managed content pages (من نحن, سياسة الخصوصية, الشروط والأحكام), the single
 * source of the website and the mobile app.
 *
 *  - المحتوى: page fields and sections (add / edit / reorder / delete sections and their blocks).
 *    "حفظ المسودة" stores the draft (visitors keep seeing the published version); "نشر" publishes
 *    it (saving first). A legal document can be published as a new version: new registrations
 *    must then accept it. "تجاهل التعديلات" returns to the published version.
 *  - SEO: the page's SEO settings (the same settings as "إدارة SEO", per page key).
 *  - معاينة: the draft drawn with the website's own components.
 * Concurrent edits are refused (409) instead of overwriting another admin's draft.
 */

const TABS = [
  { id: 'content', label: 'المحتوى', icon: 'edit_note' },
  { id: 'seo', label: 'SEO', icon: 'travel_explore' },
  { id: 'preview', label: 'معاينة', icon: 'visibility' },
];

const snapshot = (content) => JSON.stringify(content);

function PageList({ pages, selectedKey, onSelect }) {
  return (
    <nav className="adm-card adm-seo-pages" aria-label="الصفحات">
      <ul>
        {pages.map((page) => (
          <li key={page.key}>
            <button
              type="button"
              className={`adm-seo-pages__item${page.key === selectedKey ? ' is-active' : ''}`}
              aria-current={page.key === selectedKey ? 'true' : undefined}
              onClick={() => onSelect(page.key)}>
              <span className="adm-seo-pages__name">{page.label}</span>
              <span className="adm-seo-pages__path" dir="ltr">
                {page.path}
              </span>
              <span className="adm-row adm-row--wrap">
                {page.published ? <Chip tone="success">منشورة</Chip> : <Chip tone="muted">غير منشورة</Chip>}
                {page.hasUnpublishedChanges ? <Chip tone="orange">تعديلات غير منشورة</Chip> : null}
                {page.legalVersion ? <Chip tone="navy">{`الإصدار ${page.legalVersion}`}</Chip> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Preview({ page, content }) {
  if (!content.sections.length) return <p className="adm-card adm-muted">لا توجد أقسام لعرضها.</p>;
  if (page.legal) {
    return (
      <div className="adm-cms-preview adm-cms-preview--legal" dir="rtl">
        <LegalSections documentId={`preview-${page.key}`} sections={content.sections} numberBadges={LEGAL_PAGE_DESIGN[page.key]?.numberBadges} />
      </div>
    );
  }
  return (
    <div className="adm-cms-preview about-page" dir="rtl">
      <div className="about-page__inner">
        <AboutSections sections={content.sections} withPageHeading={false} />
      </div>
    </div>
  );
}

export default function AdminPagesPage() {
  const toast = useToast();
  const [list, setList] = useState({ status: 'loading', data: null, error: null });
  const [selectedKey, setSelectedKey] = useState('about');
  const [detail, setDetail] = useState({ status: 'loading', page: null, error: null });
  const [content, setContent] = useState(null);
  const [baseline, setBaseline] = useState('');
  const [errors, setErrors] = useState({});
  const [open, setOpen] = useState(() => new Set());
  const [tab, setTab] = useState('content');
  const [busy, setBusy] = useState(null); // 'save' | 'publish' | 'discard'
  const [confirm, setConfirm] = useState(null); // { kind: 'switch', key } | { kind: 'delete', index } | { kind: 'discard' } | { kind: 'publish' }
  const [newVersion, setNewVersion] = useState(true);
  const [seo, setSeo] = useState({ status: 'idle', pages: null });

  const dirty = content !== null && snapshot(content) !== baseline;
  const config = list.data?.config;
  const page = detail.page;

  const loadList = useCallback(() => {
    adminApi
      .contentPages()
      .then((data) => setList({ status: 'success', data, error: null }))
      .catch((error) => setList((s) => ({ status: 'error', data: s.data, error })));
  }, []);
  useEffect(loadList, [loadList]);

  const applyPage = useCallback((next) => {
    setDetail({ status: 'success', page: next, error: null });
    setContent(next.draft);
    setBaseline(snapshot(next.draft));
    setErrors({});
  }, []);

  // State is set only when the request settles (the "loading" state is derived from the key).
  const loadPage = useCallback(
    (key) => {
      adminApi
        .contentPage(key)
        .then((data) => {
          applyPage(data.page);
          setOpen(new Set());
        })
        .catch((error) => setDetail({ status: 'error', page: null, error, key }));
    },
    [applyPage],
  );
  useEffect(() => loadPage(selectedKey), [loadPage, selectedKey]);

  const seoRequested = useRef(false);
  const loadSeo = useCallback(() => {
    seoRequested.current = true;
    adminApi
      .seoPages()
      .then((data) => setSeo({ status: 'success', pages: data.pages ?? [] }))
      .catch(() => setSeo((s) => ({ ...s, status: 'error' })));
  }, []);
  useEffect(() => {
    if (tab === 'seo' && !seoRequested.current) loadSeo();
  }, [tab, loadSeo]);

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

  const selectPage = (key) => {
    if (key === selectedKey) return;
    if (dirty) setConfirm({ kind: 'switch', key });
    else setSelectedKey(key);
  };

  /** Shared failure handling: field errors (sections with errors are opened), conflicts, others. */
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
    if (error?.code === 'CONTENT_PAGE_CONFLICT') {
      toast.error(error.message);
      return;
    }
    toast.error(error?.message || fallback);
  };

  /** Saves the draft when it changed; returns the page as saved (or null on failure). */
  const saveDraft = async () => {
    if (!dirty) return page;
    const result = await adminApi.saveContentDraft(page.key, page.draftRevision, toPayload(content, page.legal));
    applyPage(result.page);
    loadList();
    return result.page;
  };

  const onSave = async () => {
    setBusy('save');
    try {
      await saveDraft();
      toast.success('تم حفظ المسودة. لن تظهر للزوار قبل النشر.');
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
      const result = await adminApi.publishContentPage(saved.key, {
        expectedRevision: saved.draftRevision,
        ...(saved.legal && { newLegalVersion: newVersion }),
      });
      applyPage(result.page);
      invalidateContentPage(saved.key);
      loadList();
      toast.success(saved.legal && newVersion ? `تم النشر كإصدار جديد (${result.page.legalVersion})` : 'تم نشر الصفحة على الموقع والتطبيق');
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
        const result = await adminApi.discardContentDraft(page.key, page.draftRevision);
        applyPage(result.page);
        loadList();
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
    const section = newSection(type, page.legal);
    setContent((c) => ({ ...c, sections: [...c.sections, section] }));
    setOpen((current) => new Set(current).add(section.id));
  };

  const seoPage = useMemo(() => SEO_PAGES.find((entry) => entry.key === selectedKey), [selectedKey]);
  const pages = list.data?.pages ?? [];
  const hasChanges = dirty || page?.hasUnpublishedChanges;

  return (
    <AdminLayout title="إدارة الصفحات" subtitle="محتوى صفحات من نحن وسياسة الخصوصية والشروط والأحكام على الموقع والتطبيق">
      {list.status === 'loading' && !list.data ? (
        <div className="adm-seo-layout">
          <RowsSkeleton rows={3} label="جارٍ تحميل الصفحات" />
          <CardsSkeleton count={3} lines={4} label="جارٍ تحميل المحتوى" />
        </div>
      ) : null}
      {list.status === 'error' && !list.data ? <ErrorState error={list.error} onRetry={loadList} /> : null}

      {list.data ? (
        <div className="adm-seo-layout">
          <PageList pages={pages} selectedKey={selectedKey} onSelect={selectPage} />

          <div className="adm-stack">
            {detail.status === 'error' && detail.key === selectedKey ? (
              <ErrorState
                error={detail.error}
                onRetry={() => {
                  setDetail({ status: 'loading', page: null, error: null });
                  loadPage(selectedKey);
                }}
              />
            ) : null}
            {detail.status !== 'error' && page?.key !== selectedKey ? <CardsSkeleton count={3} lines={4} label="جارٍ تحميل المحتوى" /> : null}

            {page && content && page.key === selectedKey ? (
              <>
                <div className="adm-card adm-cms-bar">
                  <div className="adm-cms-bar__status">
                    <span className="adm-row adm-row--wrap">
                      <strong>{page.label}</strong>
                      {dirty ? <Chip tone="orange" icon="edit">تعديلات غير محفوظة</Chip> : null}
                      {!dirty && page.hasUnpublishedChanges ? <Chip tone="orange" icon="schedule">مسودة غير منشورة</Chip> : null}
                      {!hasChanges ? <Chip tone="success" icon="check_circle">مطابقة للمنشور</Chip> : null}
                      {page.legalVersion ? <Chip tone="navy">{`الإصدار الحالي ${page.legalVersion}`}</Chip> : null}
                    </span>
                    <span className="adm-muted">
                      {page.publishedAt ? `آخر نشر: ${formatDate(page.publishedAt, true)}${page.publishedBy ? ` — ${page.publishedBy}` : ''}` : 'لم تُنشر بعد'}
                      {page.draftUpdatedAt ? ` · آخر حفظ للمسودة: ${formatDate(page.draftUpdatedAt, true)}${page.draftUpdatedBy ? ` — ${page.draftUpdatedBy}` : ''}` : ''}
                    </span>
                  </div>
                  <div className="adm-row adm-row--wrap">
                    <a className="adm-btn adm-btn--ghost" href={page.path} target="_blank" rel="noopener noreferrer">
                      <Icon name="open_in_new" size={18} />
                      الصفحة المنشورة
                    </a>
                    <Button variant="ghost" icon="undo" onClick={() => setConfirm({ kind: 'discard' })} disabled={!hasChanges || !page.published || Boolean(busy)} busy={busy === 'discard'}>
                      تجاهل التعديلات
                    </Button>
                    <Button variant="secondary" icon="save" onClick={onSave} disabled={!dirty || Boolean(busy)} busy={busy === 'save'}>
                      حفظ المسودة
                    </Button>
                    <Button icon="publish" onClick={() => { setNewVersion(true); setConfirm({ kind: 'publish' }); }} disabled={!hasChanges || Boolean(busy)} busy={busy === 'publish'}>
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
                  <ContentPageEditor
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
                ) : null}

                {tab === 'seo' ? (
                  seo.status === 'success' && seoPage ? (
                    <SeoEditor
                      key={seoPage.key}
                      page={seoPage}
                      saved={seo.pages.find((entry) => entry.key === seoPage.key) ?? null}
                      toast={toast}
                      onSaved={() => {
                        invalidateSeo();
                        loadSeo();
                      }}
                      onReset={() => {
                        invalidateSeo();
                        loadSeo();
                      }}
                    />
                  ) : seo.status === 'error' ? (
                    <ErrorState
                      error={{ message: 'تعذر تحميل إعدادات SEO' }}
                      onRetry={() => {
                        setSeo((current) => ({ ...current, status: 'idle' }));
                        loadSeo();
                      }}
                    />
                  ) : (
                    <CardsSkeleton count={2} lines={4} label="جارٍ تحميل إعدادات SEO" />
                  )
                ) : null}

                {tab === 'preview' ? (
                  <div className="adm-stack">
                    <p className="adm-muted">معاينة المسودة الحالية بتصميم الموقع (قبل الحفظ والنشر).</p>
                    <Preview page={page} content={toPayload(content, page.legal)} />
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      <Dialog
        open={confirm?.kind === 'switch'}
        title="تعديلات غير محفوظة"
        description="لديك تعديلات لم تُحفظ في هذه الصفحة. إذا انتقلت الآن ستفقدها."
        onClose={() => setConfirm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              البقاء في الصفحة
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const key = confirm.key;
                setConfirm(null);
                setContent(null);
                setSelectedKey(key);
              }}>
              الانتقال دون حفظ
            </Button>
          </>
        }
      />

      <Dialog
        open={confirm?.kind === 'delete'}
        title={page?.legal ? 'حذف البند؟' : 'حذف القسم؟'}
        description={
          confirm?.kind === 'delete' && content
            ? `سيُحذف "${content.sections[confirm.index]?.title?.trim() || SECTION_LABELS[content.sections[confirm.index]?.type]?.label || 'القسم'}" من المسودة. يمكنك التراجع قبل النشر بـ "تجاهل التعديلات".`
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
        description="ستعود الصفحة في المحرر إلى النسخة المنشورة، وتُحذف كل التعديلات غير المنشورة."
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
        title={`نشر ${page?.label ?? 'الصفحة'}؟`}
        description="ستظهر التعديلات فوراً لزوار الموقع ومستخدمي التطبيق."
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
        }>
        {page?.legal ? (
          <Switch
            checked={newVersion}
            onChange={setNewVersion}
            label={`نشر كإصدار جديد (${page.legalVersion} ← إصدار أحدث)`}
            description="للتغييرات الجوهرية: كل من يسجّل بعد النشر يوافق على الإصدار الجديد. أوقفه لتصحيحات لغوية لا تغيّر المعنى."
          />
        ) : null}
      </Dialog>

      {toast.element}
    </AdminLayout>
  );
}
