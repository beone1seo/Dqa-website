import { useEffect, useRef, useState } from 'react';
import { useController } from 'react-hook-form';
import { z } from 'zod';

import { documentsApi } from '../../api/documents/index.js';
import { FileDropInput, SelectField, TextArea, TextField } from '../../components/ui/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { DOCUMENT_CATEGORIES, formatBytes } from './documentFormat.js';

/** File types the backend accepts (it also checks the real content of the file). */
const ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
const ALLOWED = /\.(pdf|jpe?g|png)$/i;
const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

/** Control and bidi-override characters (the backend refuses them in names). */
const hasControlChars = (value) =>
  [...value].some((ch) => {
    const code = ch.codePointAt(0);
    return code < 0x20 || code === 0x7f || (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
  });

/** The backend's limits (GET /documents/summary); null until known, then the backend alone checks. */
const serverLimits = { maxFileBytes: null };

/**
 * Validation of the form, the same rules as the backend (which validates again). The size limit
 * is the backend's (from GET /documents/summary); until it is known the backend alone checks it.
 */
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'برجاء إدخال اسم المستند قبل الحفظ.')
    .min(2, 'اسم المستند يجب ألا يقل عن حرفين')
    .max(80, 'اسم المستند يجب ألا يزيد عن 80 حرفاً')
    .refine((value) => !hasControlChars(value), 'اسم المستند يحتوي على رموز غير مسموح بها'),
  category: z.enum(['tax', 'legal', 'identity'], { error: 'اختر نوع المستند' }),
  notes: z.string().trim().max(500, 'الملاحظات يجب ألا تزيد عن 500 حرف'),
  file: z
    .custom((value) => value instanceof File, { message: 'اختر ملف المستند' })
    .superRefine((file, ctx) => {
      if (!(file instanceof File)) return;
      if (!ALLOWED.test(file.name) && !ALLOWED_TYPES.has(file.type)) {
        ctx.addIssue({ code: 'custom', message: 'الصيغ المدعومة: PDF, JPG, PNG فقط' });
      } else if (file.size === 0) {
        ctx.addIssue({ code: 'custom', message: 'الملف فارغ' });
      } else if (serverLimits.maxFileBytes && file.size > serverLimits.maxFileBytes) {
        ctx.addIssue({ code: 'custom', message: `حجم الملف يجب ألا يزيد عن ${formatBytes(serverLimits.maxFileBytes)}` });
      }
    }),
});

/**
 * Upload form of a customer document (design: dqa_web_add_document_desktop.html), used by the Add
 * Document page and inside a request. `onStart()` runs when an upload starts; `onSaved(document)`
 * may finish the job (e.g. attach it to the request): its error is shown on the form.
 */
export function DocumentUploadForm({ className = '', submitLabel = 'حفظ المستند', onStart, onSaved, children, cancel }) {
  const [limitsText, setLimitsText] = useState('');
  /** The server refuses uploads right now (private storage not ready): said before a file is picked. */
  const [uploadsOff, setUploadsOff] = useState(false);
  const [progress, setProgress] = useState(null);
  const abort = useRef(null);

  useEffect(() => {
    let active = true;
    documentsApi
      .summary()
      .then((summary) => {
        if (!active) return;
        serverLimits.maxFileBytes = summary.limits.maxFileBytes;
        setUploadsOff(summary.uploadsAvailable === false);
        setLimitsText(`الصيغ المدعومة: ${summary.limits.fileTypes.join(', ')} (بحد أقصى ${formatBytes(summary.limits.maxFileBytes)})`);
      })
      .catch(() => {
        /* the backend still enforces the limits; the hint stays generic */
      });
    return () => {
      active = false;
      abort.current?.abort();
    };
  }, []);

  const { form, field, submit, submitting, formError } = useAuthForm({
    schema,
    defaultValues: { name: '', category: 'tax', notes: '', file: null },
    apiFields: ['name', 'category', 'notes', 'file'],
    onValid: async (values) => {
      onStart?.();
      setProgress(0);
      abort.current = new AbortController();
      try {
        const { document } = await documentsApi.upload(
          { file: values.file, name: values.name.trim(), category: values.category, notes: values.notes.trim() || undefined },
          { onProgress: setProgress, signal: abort.current.signal },
        );
        form.reset({ name: '', category: values.category, notes: '', file: null });
        await onSaved(document);
      } finally {
        setProgress(null);
      }
    },
  });

  return (
    <form className={`mydocs-form ${className}`.trim()} onSubmit={submit} noValidate>
      <div className="mydocs-form__row">
        <TextField label="اسم المستند" placeholder="مثال: شهادة القيمة المضافة" maxLength={80} autoComplete="off" {...field('name')} />
        <SelectField label="نوع المستند / التصنيف" options={DOCUMENT_CATEGORIES} {...field('category')} />
      </div>

      <FilePicker control={form.control} disabled={submitting} hint={limitsText || 'الصيغ المدعومة: PDF, JPG, PNG'} progress={progress} />

      <TextArea label="وصف أو ملاحظات (اختياري)" rows={3} placeholder="أضف أي ملاحظات حول المستند أو تاريخ الانتهاء..." maxLength={500} {...field('notes')} />

      {uploadsOff && !formError ? (
        <div className="mydocs-error-box" role="alert">
          <Icon name="error" size={20} />
          <p>رفع المستندات غير متاح حالياً، حاول مرة أخرى لاحقاً. مستنداتك المحفوظة متاحة كالمعتاد.</p>
        </div>
      ) : null}

      {formError ? (
        <div className="mydocs-error-box" role="alert">
          <Icon name="error" size={20} />
          <p>{formError}</p>
        </div>
      ) : null}

      {children}

      <div className="mydocs-form__actions">
        {cancel?.(submitting)}
        <button type="submit" className="mydocs-btn mydocs-btn--primary mydocs-btn--lg" disabled={submitting || uploadsOff} aria-busy={submitting || undefined}>
          {submitting ? <span className="dqa-spinner" aria-hidden="true" /> : <Icon name="save" size={20} />}
          <span>{submitting ? 'جارٍ الحفظ...' : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}

/**
 * File field (React Hook Form `useController`): the shared FileDropInput to pick or drop a file,
 * then the chosen file's name and size with a remove button and the upload progress.
 */
function FilePicker({ control, disabled, hint, progress }) {
  const {
    field: { ref, ...field },
    fieldState,
  } = useController({ name: 'file', control });
  const file = field.value;
  const error = fieldState.error?.message;

  if (!file) {
    return (
      <FileDropInput
        ref={ref}
        name={field.name}
        label="ملف المستند"
        title="اضغط لاختيار ملف أو اسحب الملف هنا"
        hint={hint}
        accept={ACCEPT}
        error={error}
        disabled={disabled}
        onSelect={field.onChange}
        onBlur={field.onBlur}
      />
    );
  }

  return (
    <div className="dqa-field">
      <span className="dqa-field__label">ملف المستند</span>
      <div className={`mydocs-selected${error ? ' is-invalid' : ''}`}>
        <div className="mydocs-selected__info">
          <Icon name={/\.pdf$/i.test(file.name) ? 'picture_as_pdf' : 'image'} size={22} />
          <div>
            <span className="mydocs-selected__name" title={file.name}>{file.name}</span>
            <span className="mydocs-selected__size">{formatBytes(file.size)}</span>
          </div>
        </div>
        <button type="button" className="mydocs-close" aria-label="إزالة الملف" disabled={disabled} onClick={() => field.onChange(null)}>
          <Icon name="close" size={16} />
        </button>
        {progress !== null ? (
          <div className="mydocs-progress" role="progressbar" aria-label="تقدم رفع الملف" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <span className="mydocs-progress__bar" style={{ width: `${progress}%` }} />
            <span className="mydocs-progress__text">{progress < 100 ? `جارٍ الرفع ${progress}%` : 'جارٍ الحفظ...'}</span>
          </div>
        ) : null}
      </div>
      {error ? (
        <p className="dqa-field__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
