import { useCallback, useEffect, useMemo, useState } from 'react';

import { AdminInput } from '../../components/ui/AdminFields.jsx';
import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { invalidateCatalog } from '../../features/catalog/catalog-store.js';
import { assetUrl, normalizeArabic } from '../../features/catalog/catalog-utils.js';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { Button, Chip, EmptyState, ErrorState, IconButton, RowsSkeleton } from './components/AdminUi.jsx';
import { useToast } from './components/use-toast.jsx';
import { DeleteServiceDialog, ServiceFormDialog } from './components/ServiceDialogs.jsx';

/** Children per parent id ('' = main services), in display order. */
function indexChildren(services) {
  const map = new Map();
  for (const service of services) {
    const key = service.parentId ?? '';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(service);
  }
  for (const list of map.values()) list.sort((a, b) => a.order - b.order);
  return map;
}

/**
 * Services Management: the whole hierarchy as an expandable tree. Every node can be edited,
 * (de)activated, moved up / down among its siblings, given sub-services (unlimited depth) or
 * deleted (with a preview of what that affects).
 */
export default function AdminServicesPage() {
  const toast = useToast();
  const [state, setState] = useState({ status: 'loading', services: [], error: null });
  const [expanded, setExpanded] = useState(() => new Set());
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // { service } | { parentId }
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const { services } = await adminApi.services();
      setState({ status: 'success', services, error: null });
      return services;
    } catch (error) {
      setState((s) => ({ ...s, status: s.services.length ? 'success' : 'error', error }));
      if (state.services.length) toast.error(error.message);
      return null;
    }
  }, [state.services.length, toast]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const services = state.services;
  const children = useMemo(() => indexChildren(services), [services]);

  // Search: matching nodes plus their ancestors (so the path stays visible).
  const visible = useMemo(() => {
    const q = normalizeArabic(query);
    if (!q) return null;
    const byId = new Map(services.map((s) => [s.id, s]));
    const keep = new Set();
    for (const s of services) {
      if (normalizeArabic(`${s.title} ${s.listTitle} ${s.category} ${s.slug} ${s.keywords}`).includes(q)) {
        let node = s;
        while (node && !keep.has(node.id)) {
          keep.add(node.id);
          node = node.parentId ? byId.get(node.parentId) : null;
        }
      }
    }
    return keep;
  }, [services, query]);

  const toggle = (id) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const expandAll = () => setExpanded(new Set(services.filter((s) => children.has(s.id)).map((s) => s.id)));
  const collapseAll = () => setExpanded(new Set());

  const afterChange = async (message) => {
    invalidateCatalog();
    await load();
    if (message) toast.success(message);
  };

  const move = async (service, direction) => {
    const siblings = children.get(service.parentId ?? '') ?? [];
    const index = siblings.findIndex((s) => s.id === service.id);
    const target = index + direction;
    if (target < 0 || target >= siblings.length) return;
    const ids = siblings.map((s) => s.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusyId(service.id);
    try {
      await adminApi.reorderServices(service.parentId ?? null, ids);
      await afterChange();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (service) => {
    setBusyId(service.id);
    try {
      await adminApi.updateService(service.id, { isActive: !service.isActive });
      await afterChange(service.isActive ? 'تم إيقاف الخدمة وإخفاؤها مع خدماتها الفرعية' : 'تم تفعيل الخدمة');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const renderLevel = (parentKey, depth) => {
    const list = (children.get(parentKey) ?? []).filter((s) => !visible || visible.has(s.id));
    if (list.length === 0) return null;
    return (
      <ul className={`adm-tree${depth === 0 ? ' adm-tree--root' : ''}`} role={depth === 0 ? 'tree' : 'group'}>
        {list.map((service) => {
          const kids = children.get(service.id) ?? [];
          const open = visible ? true : expanded.has(service.id);
          const allSiblings = children.get(parentKey) ?? [];
          const position = allSiblings.findIndex((s) => s.id === service.id);
          return (
            <li key={service.id} role="treeitem" aria-expanded={kids.length ? open : undefined} aria-level={depth + 1}>
              <div className={`adm-node${service.isActive ? '' : ' is-inactive'}${busyId === service.id ? ' is-busy' : ''}`}>
                <button
                  type="button"
                  className="adm-node__toggle"
                  aria-label={open ? 'إخفاء الخدمات الفرعية' : 'عرض الخدمات الفرعية'}
                  onClick={() => toggle(service.id)}
                  disabled={kids.length === 0}>
                  {kids.length ? <Icon name={open ? 'expand_more' : 'chevron_right'} size={20} /> : <span className="adm-node__dot" aria-hidden="true" />}
                </button>
                {service.visualType === 'image' && service.imageUrl ? (
                  <img className="adm-node__thumb" src={assetUrl(service.imageUrl)} alt={`صورة خدمة «${service.title}»`} />
                ) : (
                  <span className="adm-node__icon" aria-hidden="true">
                    <Icon name={service.icon} size={20} />
                  </span>
                )}
                <div className="adm-node__copy">
                  <span className="adm-node__title">{service.title}</span>
                  <span className="adm-node__meta">
                    <span dir="ltr">/{service.slug}</span>
                    {depth === 0 && service.category ? <span>• {service.category}</span> : null}
                  </span>
                </div>
                <div className="adm-node__chips">
                  {!service.isActive ? <Chip tone="muted" icon="visibility_off">غير مفعّلة</Chip> : null}
                  {depth === 0 && service.showOnHome ? <Chip tone="navy" icon="home">الرئيسية</Chip> : null}
                  {kids.length ? <Chip tone="neutral">{kids.length.toLocaleString('ar-EG')} فرعية</Chip> : null}
                  {service.referenceCount ? (
                    <Chip tone="orange" icon="alt_route" title="عدد إجابات الفحص السريع التي تفتح هذه الخدمة">
                      {service.referenceCount.toLocaleString('ar-EG')} في الفحص
                    </Chip>
                  ) : null}
                </div>
                <div className="adm-node__actions">
                  <IconButton icon="arrow_upward" label="تحريك لأعلى" onClick={() => void move(service, -1)} disabled={position <= 0 || busyId !== null} />
                  <IconButton icon="arrow_downward" label="تحريك لأسفل" onClick={() => void move(service, 1)} disabled={position >= allSiblings.length - 1 || busyId !== null} />
                  <IconButton icon="add" label="إضافة خدمة فرعية" onClick={() => setEditing({ parentId: service.id })} />
                  <IconButton icon="edit" label="تعديل" onClick={() => setEditing({ service })} />
                  <IconButton
                    icon={service.isActive ? 'visibility_off' : 'visibility'}
                    label={service.isActive ? 'إيقاف' : 'تفعيل'}
                    onClick={() => void toggleActive(service)}
                    disabled={busyId !== null}
                  />
                  <IconButton icon="delete" label="حذف" variant="danger" onClick={() => setDeleting(service)} />
                </div>
              </div>
              {kids.length && open ? renderLevel(service.id, depth + 1) : null}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <AdminLayout
      title="إدارة الخدمات"
      subtitle="الخدمات الرئيسية والفرعية بكل المستويات، كما تظهر في الموقع والتطبيق"
      actions={
        <Button icon="add" onClick={() => setEditing({ parentId: null })}>
          خدمة رئيسية
        </Button>
      }>
      {state.status === 'loading' ? <RowsSkeleton rows={8} label="جارٍ تحميل الخدمات" /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={() => void load()} /> : null}
      {state.status === 'success' ? (
        <div className="adm-stack">
          <div className="adm-toolbar">
            <div className="adm-search">
              <Icon name="search" size={20} />
              <AdminInput type="search" placeholder="ابحث في الخدمات…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="ابحث في الخدمات" />
            </div>
            <div className="adm-row">
              <Button variant="ghost" icon="unfold_more" onClick={expandAll}>
                فتح الكل
              </Button>
              <Button variant="ghost" icon="unfold_less" onClick={collapseAll}>
                طي الكل
              </Button>
            </div>
          </div>
          {services.length === 0 ? (
            <EmptyState
              icon="account_tree"
              title="لا توجد خدمات بعد"
              text="أضف أول خدمة رئيسية، ثم أضف تحتها الخدمات الفرعية بأي عدد من المستويات."
              action={
                <Button icon="add" onClick={() => setEditing({ parentId: null })}>
                  إضافة خدمة رئيسية
                </Button>
              }
            />
          ) : visible && visible.size === 0 ? (
            <EmptyState icon="search_off" title="لا توجد نتائج" text="جرّب كلمة أخرى." />
          ) : (
            <div className="adm-card adm-card--flush">{renderLevel('', 0)}</div>
          )}
        </div>
      ) : null}

      <ServiceFormDialog
        open={Boolean(editing)}
        service={editing?.service ?? null}
        parentId={editing?.parentId ?? null}
        services={services}
        onClose={() => setEditing(null)}
        onSaved={(saved, message) => {
          setEditing(null);
          if (saved?.parentId) setExpanded((current) => new Set(current).add(saved.parentId));
          void afterChange(message);
        }}
      />
      <DeleteServiceDialog
        service={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={(result) => {
          setDeleting(null);
          const detached = result?.detachedOptions ? ` وتمت معالجة ${result.detachedOptions} إجابة في الفحص السريع` : '';
          void afterChange(`تم الحذف${detached}`);
        }}
      />
      {toast.element}
    </AdminLayout>
  );
}
