import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { adminApi } from '../../../api/admin/index.js';
import { Icon } from '../../../design-system/Icon.jsx';
import { assetUrl } from '../../../features/catalog/catalog-utils.js';
import { Button, Field } from './AdminUi.jsx';

// ---------------------------------------------------------------- icons
let iconsRequest = null;
/** Icons allowed by the backend (the ones that render in both the website and the app). */
function useAllowedIcons(enabled = true) {
  const [icons, setIcons] = useState([]);
  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    iconsRequest ??= adminApi.icons().then((payload) => payload.icons ?? []).catch((error) => {
      iconsRequest = null;
      throw error;
    });
    iconsRequest.then((list) => active && setIcons(list)).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [enabled]);
  return icons;
}

/** `icons`: a fixed list (e.g. the content pages' icons); otherwise the services' allowed icons. */
export function IconPicker({ label = 'الأيقونة', value, onChange, error, icons: fixedIcons }) {
  const allowedIcons = useAllowedIcons(!fixedIcons);
  const icons = fixedIcons ?? allowedIcons;
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const listId = useId();
  const shown = icons.filter((name) => name.includes(filter.trim().toLowerCase()));
  return (
    <Field label={label} error={error} hint="الأيقونات المتاحة تعمل في الموقع والتطبيق.">
      <div className="adm-iconpick">
        <button type="button" className="adm-iconpick__current" aria-expanded={open} aria-controls={listId} onClick={() => setOpen((o) => !o)}>
          <span className="adm-iconpick__preview" aria-hidden="true">
            <Icon name={value || 'folder_open'} size={22} />
          </span>
          <span className="adm-iconpick__name">{value || 'folder_open'}</span>
          <Icon name={open ? 'expand_less' : 'expand_more'} size={20} />
        </button>
        {open ? (
          <div id={listId} className="adm-iconpick__panel">
            <input className="adm-input adm-input--sm" placeholder="ابحث باسم الأيقونة (بالإنجليزية)" value={filter} onChange={(event) => setFilter(event.target.value)} dir="ltr" />
            <div className="adm-iconpick__grid" role="listbox" aria-label="الأيقونات">
              {shown.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="option"
                  aria-selected={name === value}
                  className={`adm-iconpick__item${name === value ? ' is-selected' : ''}`}
                  title={name}
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}>
                  <Icon name={name} size={22} />
                </button>
              ))}
              {shown.length === 0 ? <p className="adm-muted">لا توجد نتائج.</p> : null}
            </div>
          </div>
        ) : null}
      </div>
    </Field>
  );
}

// ---------------------------------------------------------------- image
export function ImageField({ label = 'الصورة (اختياري)', value, onChange, error, hint = 'PNG أو JPG أو WebP حتى 2 ميجابايت، أو رابط https.', wide = false }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const preview = assetUrl(value);

  const upload = async (file) => {
    if (!file) return;
    setUploadError(null);
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setUploadError('اختر صورة PNG أو JPG أو WebP');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('حجم الصورة يجب ألا يزيد عن 2 ميجابايت');
      return;
    }
    setUploading(true);
    try {
      const { url } = await adminApi.uploadImage(file);
      onChange(url);
    } catch (err) {
      setUploadError(err?.fieldErrors?.image || err?.message || 'تعذر رفع الصورة');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Field label={label} error={uploadError || error} hint={hint}>
      <div className="adm-image">
        <div className={`adm-image__preview${wide ? ' adm-image__preview--wide' : ''}`}>{preview ? <img src={preview} alt="" /> : <Icon name="image" size={28} />}</div>
        <div className="adm-image__controls">
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(event) => void upload(event.target.files?.[0])} />
          <div className="adm-row">
            <Button variant="secondary" icon="upload" busy={uploading} onClick={() => fileRef.current?.click()}>
              رفع صورة
            </Button>
            {value ? (
              <Button variant="ghost" icon="delete" onClick={() => onChange('')}>
                إزالة
              </Button>
            ) : null}
          </div>
          <input
            className="adm-input adm-input--sm"
            dir="ltr"
            placeholder="https://…"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-label="رابط الصورة"
          />
        </div>
      </div>
    </Field>
  );
}

// ---------------------------------------------------------------- services
/** Full path ("الخدمة › الفرعية › …") of every service, from the admin flat list. */
export function useServicePaths(services) {
  return useMemo(() => {
    const byId = new Map((services ?? []).map((s) => [s.id, s]));
    const paths = new Map();
    for (const service of services ?? []) {
      const parts = [];
      let node = service;
      let guard = 0;
      while (node && guard++ < 50) {
        parts.unshift(node.title);
        node = node.parentId ? byId.get(node.parentId) : null;
      }
      paths.set(service.id, parts.join(' › '));
    }
    return paths;
  }, [services]);
}

/**
 * Pick a service at any depth. Options are indented by depth and searchable by their full path;
 * inactive services are marked.
 */
export function ServicePicker({ label = 'الخدمة', services, value, onChange, error, excludeIds, allowNone = false, noneLabel = '— بدون —' }) {
  const id = useId();
  const paths = useServicePaths(services);
  return (
    <Field label={label} error={error} htmlFor={id}>
      <select id={id} className="adm-input adm-select" value={value ?? ''} onChange={(event) => onChange(event.target.value || null)} aria-invalid={Boolean(error)}>
        {allowNone ? <option value="">{noneLabel}</option> : <option value="" disabled>اختر خدمة…</option>}
        {(services ?? [])
          .filter((s) => !excludeIds?.has(s.id))
          .map((service) => (
            <option key={service.id} value={service.id} title={paths.get(service.id)}>
              {`${'   '.repeat(service.depth)}${service.depth ? '↳ ' : ''}${service.title}${service.isActive ? '' : ' (غير مفعّلة)'}`}
            </option>
          ))}
      </select>
    </Field>
  );
}
