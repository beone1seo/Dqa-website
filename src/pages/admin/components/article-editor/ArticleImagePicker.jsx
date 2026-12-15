import { useState } from 'react';

import { adminApi } from '../../../../api/admin/index.js';
import { FileDropInput } from '../../../../components/ui/FileDropInput.jsx';
import { assetUrl } from '../../../../features/catalog/catalog-utils.js';
import { Button } from '../AdminUi.jsx';

const MAX_BYTES = 8 * 1024 * 1024;

/**
 * An article image (cover, image inside the content, Open Graph image). The file is uploaded at
 * once and optimized by the API (resized, converted to WebP, stored once even if uploaded again);
 * the value is { key, url, width, height } of the stored image. Images an article stops using are
 * cleaned up by the API, so replacing or removing one here never leaves files behind.
 */
export function ArticleImagePicker({ label, value, onChange, error, hint = 'PNG أو JPG أو WebP حتى 8 ميجابايت. تُضغط الصورة وتُحوّل إلى WebP تلقائياً.', removable = true }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const upload = async (file) => {
    setUploadError('');
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return setUploadError('اختر صورة PNG أو JPG أو WebP');
    if (file.size > MAX_BYTES) return setUploadError('حجم الصورة يجب ألا يزيد عن 8 ميجابايت');
    setUploading(true);
    try {
      const image = await adminApi.uploadArticleImage(file);
      onChange({ key: image.key, url: image.url, width: image.width, height: image.height });
    } catch (err) {
      setUploadError(err?.fieldErrors?.image || err?.message || 'تعذر رفع الصورة');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="adm-article-image">
      {value ? (
        <figure className="adm-article-image__preview">
          <img src={assetUrl(value.url)} alt={`معاينة ${label}`} width={value.width} height={value.height} loading="lazy" />
          <figcaption className="adm-muted">
            {label} · {value.width}×{value.height}
          </figcaption>
        </figure>
      ) : null}
      <FileDropInput
        label={value ? undefined : label}
        title={uploading ? 'جارٍ رفع الصورة وتحسينها…' : value ? 'استبدال الصورة: اسحبها هنا أو اضغط للاختيار' : 'اسحب الصورة هنا أو اضغط للاختيار'}
        hint={hint}
        accept="image/png,image/jpeg,image/webp"
        disabled={uploading}
        error={uploadError || error}
        onSelect={(file) => void upload(file)}
      />
      {value && removable ? (
        <div className="adm-row">
          <Button variant="ghost" icon="delete" onClick={() => onChange(null)} disabled={uploading}>
            إزالة الصورة
          </Button>
        </div>
      ) : null}
    </div>
  );
}
