import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { invalidateContentPage } from '../../features/content-pages/content-pages-store.js';
import { invalidateSeo } from '../../features/seo/seo-store.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { AboutSections } from '../about/AboutPage.jsx';
import { LegalSections } from '../legal/components/LegalSections.jsx';
import { legalDesign } from '../legal/legalPageContent.js';
import { ContentPageEditor } from './components/ContentPageEditor.jsx';
import { newSection, SECTION_LABELS, toPayload } from './components/content-page-model.js';
import { SitePageManager } from './components/SitePageManager.jsx';
import { SlugChangeDialog, SlugField } from './components/SlugControls.jsx';
import { normalizeSlug } from './components/slug-utils.js';
import { Button, CardsSkeleton, Chip, Dialog, ErrorState, IconButton, RowsSkeleton, SelectInput, Switch, TextInput } from './components/AdminUi.jsx';
import { apiFieldErrors, formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';


const TABS = [
  { id: 'content', label: 'المحتوى', icon: 'edit_note' },
  { id: 'settings', label: 'الرابط والإعدادات', icon: 'link' },
  { id: 'preview', label: 'معاينة', icon: 'visibility' },
];

const snapshot = (content) => JSON.stringify(content);

/** Design of the page: numbered clauses ("legal" layout) or the من نحن sections. */
const isLegalLayout = (page) => (page?.layout ? page.layout === 'legal' : Boolean(page?.legal));

const LAYOUT_LABELS = { sections: 'أقسام (تصميم من نحن)', legal: 'بنود (تصميم الوثائق القانونية)' };

/** The fixed website pages (header and extra sections), each edited on its own. */
function SitePageList({ list, selected, onSelect, onRetry }) {
  return (
    <div className="adm-seo-pages__group">
      <p className="adm-field__label">صفحات الموقع</p>
      {list.status === 'error' && !list.data ? (
        <div className="adm-stack adm-stack--sm">
          <p className="adm-muted">تعذر تحميل صفحات الموقع.</p>
          <Button variant="secondary" icon="refresh" onClick={onRetry}>
            إعادة المحاولة
          </Button>
        </div>
      ) : null}
      {!list.data && list.status !== 'error' ? <RowsSkeleton rows={3} label="جارٍ تحميل صفحات الموقع" /> : null}
      {list.data ? (
        <ul>
          {list.data.pages.map((page) => (
            <li key={page.key}>
              <button
                type="button"
                className={`adm-seo-pages__item${page.key === selected ? ' is-active' : ''}`}
                aria-current={page.key === selected ? 'true' : undefined}
                onClick={() => onSelect(page.key)}>
                <span className="adm-seo-pages__name">{page.label}</span>
                <span className="adm-seo-pages__path" dir="ltr">
                  {page.path}
                </span>
                <span className="adm-row adm-row--wrap">
                  {page.published ? <Chip tone="success">منشورة</Chip> : <Chip tone="muted">غير منشورة</Chip>}
                  {page.hasUnpublishedChanges ? <Chip tone="orange">تعديلات غير منشورة</Chip> : null}
                  {page.heroManagedIn ? <Chip tone="muted">أقسام إضافية</Chip> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PageList({ pages, selectedKey, onSelect, onAdd, onMove, moving, siteList, selectedSite, onSelectSite, onRetrySites }) {
  return (
    <nav className="adm-card adm-seo-pages" aria-label="الصفحات">
      <SitePageList list={siteList} selected={selectedSite} onSelect={onSelectSite} onRetry={onRetrySites} />
      <p className="adm-field__label">صفحات المحتوى</p>
      <Button variant="secondary" icon="add" onClick={onAdd}>
        إضافة صفحة
      </Button>
      <ul>
        {pages.map((page, index) => (
          <li key={page.key} className="adm-row">
            <span className="adm-stack adm-stack--sm">
              <IconButton icon="arrow_upward" label={`نقل ${page.label} لأعلى`} onClick={() => onMove(index, -1)} disabled={moving || index === 0} />
              <IconButton icon="arrow_downward" label={`نقل ${page.label} لأسفل`} onClick={() => onMove(index, 1)} disabled={moving || index === pages.length - 1} />
            </span>
            <button
              type="button"
              className={`adm-seo-pages__item${!selectedSite && page.key === selectedKey ? ' is-active' : ''}`}
              aria-current={!selectedSite && page.key === selectedKey ? 'true' : undefined}
              onClick={() => onSelect(page.key)}>
              <span className="adm-seo-pages__name">{page.label}</span>
              <span className="adm-seo-pages__path" dir="ltr">
                {page.path}
              </span>
              <span className="adm-row adm-row--wrap">
                {page.published ? <Chip tone="success">منشورة</Chip> : <Chip tone="muted">غير منشورة</Chip>}
                {page.hasUnpublishedChanges ? <Chip tone="orange">تعديلات غير منشورة</Chip> : null}
                {page.legalVersion ? <Chip tone="navy">{`الإصدار ${page.legalVersion}`}</Chip> : null}
                {page.system ? <Chip tone="muted">أساسية</Chip> : null}
                {page.showInMenu ? <Chip tone="muted" icon="menu">في القوائم</Chip> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** New page: title, address and design. It starts as an unpublished draft. */
function AddPageDialog({ open, layouts, onClose, onCreated, toast }) {
  const [form, setForm] = useState({ title: '', slug: '', layout: 'sections', showInMenu: false });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const close = () => {
    if (saving) return;
    setForm({ title: '', slug: '', layout: 'sections', showInMenu: false });
    setErrors({});
    onClose();
  };

  const submit = async (event) => {
    event.preventDefault();
    const slug = normalizeSlug(form.slug);
    if (!form.title.trim()) {
      setErrors({ title: 'العنوان مطلوب' });
      return;
    }
    setSaving(true);
    try {
      const result = await adminApi.createContentPage({ title: form.title.trim(), layout: form.layout, showInMenu: form.showInMenu, ...(slug && { slug }) });
      toast.success('تمت إضافة الصفحة كمسودة. انشرها لتظهر للزوار.');
      setForm({ title: '', slug: '', layout: 'sections', showInMenu: false });
      setErrors({});
      onCreated(result.page);
    } catch (error) {
      const fields = apiFieldErrors(error);
      if (Object.keys(fields).length) setErrors(fields);
      else toast.error(error?.message || 'تعذر إضافة الصفحة');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      title="إضافة صفحة"
      description="تُضاف الصفحة كمسودة غير منشورة: أضف محتواها ثم انشرها لتظهر على الموقع والتطبيق."
      onClose={close}
      busy={saving}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>
            إلغاء
          </Button>
          <Button icon="add" busy={saving} type="submit" form="adm-add-page">
            إضافة
          </Button>
        </>
      }>
      <form id="adm-add-page" className="adm-stack" onSubmit={submit} noValidate>
        <TextInput label="عنوان الصفحة" required maxLength={120} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={errors.title} />
        <SlugField
          kind="page"
          value={form.slug}
          onChange={(slug) => setForm((f) => ({ ...f, slug }))}
          prefix="/"
          hint="فارغ = يُنشأ تلقائياً. لا يمكن استخدام عناوين صفحات الموقع الثابتة."
          error={errors.slug}
        />
        <SelectInput label="التصميم" value={form.layout} onChange={(e) => setForm((f) => ({ ...f, layout: e.target.value }))} error={errors.layout}>
          {layouts.map((layout) => (
            <option key={layout} value={layout}>
              {LAYOUT_LABELS[layout] ?? layout}
            </option>
          ))}
        </SelectInput>
        <Switch checked={form.showInMenu} onChange={(showInMenu) => setForm((f) => ({ ...f, showInMenu }))} label="إظهار في قوائم الموقع والتطبيق" />
      </form>
    </Dialog>
  );
}

/** Address (slug) and menu settings of one page, plus deletion of an added page. */
function PageSettings({ page, onSaved, onDeleted, toast }) {
  const [slug, setSlug] = useState(page.slug ?? '');
  const [showInMenu, setShowInMenu] = useState(Boolean(page.showInMenu));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'slug' | 'delete'

  const nextSlug = normalizeSlug(slug);
  const slugChanged = nextSlug !== page.slug;
  const changed = slugChanged || showInMenu !== Boolean(page.showInMenu);

  const save = async (confirmSlugChange = false) => {
    if (slugChanged && !confirmSlugChange) {
      setConfirm('slug');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await adminApi.updateContentPageSettings(page.key, {
        ...(slugChanged && { slug: nextSlug, confirmSlugChange: true }),
        showInMenu,
      });
      setConfirm(null);
      toast.success(slugChanged ? 'تم تغيير الرابط. الرابط القديم يحوّل إلى الجديد.' : 'تم حفظ الإعدادات');
      onSaved(result.page);
    } catch (err) {
      setConfirm(null);
      const fields = apiFieldErrors(err);
      if (fields.slug) setError(fields.slug);
      else toast.error(err?.message || 'تعذر حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await adminApi.deleteContentPage(page.key);
      toast.success('تم حذف الصفحة');
      setConfirm(null);
      onDeleted(page.key);
    } catch (err) {
      toast.error(err?.message || 'تعذر حذف الصفحة');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adm-card adm-stack">
      <SlugField
        kind="page"
        value={slug}
        onChange={setSlug}
        exclude={page.key}
        current={page.slug}
        prefix="/"
        required
        hint="عند تغييره يظل الرابط القديم يعمل ويحوّل للرابط الجديد."
        error={error}
      />
      <Switch checked={showInMenu} onChange={setShowInMenu} label="إظهار في قوائم الموقع والتطبيق" description="تظهر الصفحة المنشورة في تذييل الموقع وقائمة التطبيق." />
      <p className="adm-muted">{`التصميم: ${LAYOUT_LABELS[page.layout] ?? page.layout}`}</p>
      <div className="adm-row adm-row--wrap">
        <Button icon="save" onClick={() => save(false)} disabled={!changed || saving || !nextSlug} busy={saving && confirm !== 'delete'}>
          حفظ الإعدادات
        </Button>
        {!page.system ? (
          <Button variant="ghost" icon="delete" onClick={() => setConfirm('delete')} disabled={saving}>
            حذف الصفحة
          </Button>
        ) : (
          <span className="adm-muted">صفحة أساسية: لا يمكن حذفها.</span>
        )}
      </div>

      <SlugChangeDialog open={confirm === 'slug'} oldPath={`/${page.slug}`} newPath={`/${nextSlug}`} busy={saving} onCancel={() => setConfirm(null)} onConfirm={() => save(true)} />

      <Dialog
        open={confirm === 'delete'}
        title={`حذف ${page.label}؟`}
        description="ستُحذف الصفحة ومحتواها وإعدادات SEO الخاصة بها نهائياً، ولن يعمل رابطها بعد الآن."
        onClose={() => setConfirm(null)}
        busy={saving}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)} disabled={saving}>
              إلغاء
            </Button>
            <Button variant="danger" icon="delete" onClick={remove} busy={saving}>
              حذف نهائياً
            </Button>
          </>
        }
      />
    </div>
  );
}

function Preview({ page, content }) {
  if (!content.sections.length) return <p className="adm-card adm-muted">لا توجد أقسام لعرضها.</p>;
  if (isLegalLayout(page)) {
    return (
      <div className="adm-cms-preview adm-cms-preview--legal" dir="rtl">
        <LegalSections documentId={`preview-${page.key}`} sections={content.sections} numberBadges={legalDesign(page.key).numberBadges} />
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
  const [adding, setAdding] = useState(false);
  const [moving, setMoving] = useState(false);
  /** Website page being edited (null: a content page is). */
  const [selectedSite, setSelectedSite] = useState(null);
  const [siteDirty, setSiteDirty] = useState(false);
  const [siteList, setSiteList] = useState({ status: 'loading', data: null, error: null });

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

  const loadSiteList = useCallback(() => {
    adminApi
      .sitePages()
      .then((data) => setSiteList({ status: 'success', data, error: null }))
      .catch((error) => setSiteList((s) => ({ status: 'error', data: s.data, error })));
  }, []);
  useEffect(loadSiteList, [loadSiteList]);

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

  /** Opens a page: { kind: 'content' | 'site', key }. */
  const goTo = (target) => {
    setSiteDirty(false);
    if (target.kind === 'site') {
      // Unsaved edits of the content page are dropped (confirmed before).
      if (dirty) {
        setContent(page?.draft ?? null);
        setErrors({});
      }
      setSelectedSite(target.key);
      return;
    }
    setSelectedSite(null);
    if (target.key !== selectedKey) {
      setContent(null);
      setTab('content');
      setSelectedKey(target.key);
    }
  };

  const select = (target) => {
    const current = target.kind === 'site' ? selectedSite === target.key : !selectedSite && selectedKey === target.key;
    if (current) return;
    if (dirty || siteDirty) setConfirm({ kind: 'switch', target });
    else goTo(target);
  };
  const selectPage = (key) => select({ kind: 'content', key });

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
    const result = await adminApi.saveContentDraft(page.key, page.draftRevision, toPayload(content, isLegalLayout(page)));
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
    const section = newSection(type, isLegalLayout(page));
    setContent((c) => ({ ...c, sections: [...c.sections, section] }));
    setOpen((current) => new Set(current).add(section.id));
  };

  /** Moves a page one place up / down (order of the menus and lists), saved at once. */
  const movePage = async (index, delta) => {
    const keys = (list.data?.pages ?? []).map((p) => p.key);
    const target = index + delta;
    if (target < 0 || target >= keys.length) return;
    [keys[index], keys[target]] = [keys[target], keys[index]];
    setMoving(true);
    try {
      const data = await adminApi.reorderContentPages(keys);
      setList({ status: 'success', data, error: null });
      invalidateContentPage(keys[index]);
    } catch (error) {
      toast.error(error?.message || 'تعذر تغيير الترتيب');
      loadList();
    } finally {
      setMoving(false);
    }
  };

  /** After a settings change: the page and the public caches (content, SEO) follow the new address. */
  const onSettingsSaved = (next) => {
    setDetail((d) => ({ ...d, page: { ...d.page, ...next, draft: d.page.draft } }));
    invalidateContentPage(next.key);
    invalidateSeo();
    loadList();
  };

  const onPageDeleted = (key) => {
    invalidateContentPage(key);
    invalidateSeo();
    setContent(null);
    setTab('content');
    setSelectedKey('about');
    loadList();
  };

  const pages = list.data?.pages ?? [];
  const hasChanges = dirty || page?.hasUnpublishedChanges;

  return (
    <AdminLayout title="إدارة الصفحات" subtitle="محتوى صفحات الموقع (الواجهة، الأزرار، الصور والأقسام) لكل صفحة على حدة، وصفحات المحتوى: من نحن، الوثائق القانونية والصفحات المضافة. إعدادات SEO في «إدارة SEO».">
      {list.status === 'loading' && !list.data ? (
        <div className="adm-seo-layout">
          <RowsSkeleton rows={3} label="جارٍ تحميل الصفحات" />
          <CardsSkeleton count={3} lines={4} label="جارٍ تحميل المحتوى" />
        </div>
      ) : null}
      {list.status === 'error' && !list.data ? <ErrorState error={list.error} onRetry={loadList} /> : null}

      {list.data ? (
        <div className="adm-seo-layout">
          <PageList
            pages={pages}
            selectedKey={selectedKey}
            onSelect={selectPage}
            onAdd={() => setAdding(true)}
            onMove={movePage}
            moving={moving}
            siteList={siteList}
            selectedSite={selectedSite}
            onSelectSite={(key) => select({ kind: 'site', key })}
            onRetrySites={() => {
              setSiteList({ status: 'loading', data: null, error: null });
              loadSiteList();
            }}
          />

          {selectedSite ? (
            <div className="adm-stack">
              <SitePageManager key={selectedSite} pageKey={selectedSite} toast={toast} onDirtyChange={setSiteDirty} onListChanged={loadSiteList} />
            </div>
          ) : (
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
                        <span className="adm-muted">تعديل صفحة:</span>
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
                      <a title={`فتح صفحة «${page.label}» المنشورة في نافذة جديدة`} className="adm-btn adm-btn--ghost" href={page.path} target="_blank" rel="noopener noreferrer">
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

                  {tab === 'settings' ? <PageSettings key={`${page.key}:${page.slug}`} page={page} toast={toast} onSaved={onSettingsSaved} onDeleted={onPageDeleted} /> : null}

                  {tab === 'preview' ? (
                    <div className="adm-stack">
                      <p className="adm-muted">معاينة المسودة الحالية بتصميم الموقع (قبل الحفظ والنشر).</p>
                      <Preview page={page} content={toPayload(content, isLegalLayout(page))} />
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          )}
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
                const target = confirm.target;
                setConfirm(null);
                goTo(target);
              }}>
              الانتقال دون حفظ
            </Button>
          </>
        }
      />

      <Dialog
        open={confirm?.kind === 'delete'}
        title={isLegalLayout(page) ? 'حذف البند؟' : 'حذف القسم؟'}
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

      <AddPageDialog
        open={adding}
        layouts={config?.layouts ?? ['sections', 'legal']}
        toast={toast}
        onClose={() => setAdding(false)}
        onCreated={(created) => {
          setAdding(false);
          loadList();
          setContent(null);
          setTab('content');
          setSelectedSite(null);
          setSelectedKey(created.key);
        }}
      />

      {toast.element}
    </AdminLayout>
  );
}
