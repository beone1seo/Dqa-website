import { useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';

import { Icon } from '../../../design-system/Icon.jsx';
import { EVENT_ICONS, FILE_KINDS, MESSAGE_KINDS, ROLE_LABELS, chooseFile, describeEvent, formatBytes, money, n, offerTone, statusLabel } from '../reviewRequestLabels.js';
import { MessageExtras, ReplyExtrasFields } from './ReplyExtras.jsx';
import { useReplyExtras } from './useReplyExtras.js';
import { Button, Chip, Dialog, EmptyState, IconButton, SelectInput, Switch, TextInput } from './AdminUi.jsx';
import { formatDate } from './admin-format.js';

/**
 * Building blocks of the admin review request page (pages/admin/AdminReviewRequestDetailPage.jsx).
 * Every `onSubmit` / `onSave` returns `{ ok, error }` from the page's mutation helper; on failure
 * the form shows the server's field errors (422) or its message (e.g. a 409 conflict).
 */

const MESSAGE_MAX = 3000;
const ACCEPTED_FILES = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

/** Applies API field errors to a react-hook-form form; returns the messages that matched no field. */
function applyFieldErrors(error, setError, fieldNames, mapKey = (key) => key) {
  const rest = [];
  for (const [key, message] of Object.entries(error?.fieldErrors ?? {})) {
    const name = mapKey(key);
    if (name && fieldNames.some((field) => name === field || name.startsWith(`${field}.`))) setError(name, { type: 'server', message });
    else rest.push(message);
  }
  return rest;
}

function FormAlert({ children }) {
  if (!children) return null;
  return (
    <p className="adm-alert" role="alert">
      <Icon name="error" size={18} />
      {children}
    </p>
  );
}

// ---------------------------------------------------------------- status

const STATUS_HELP = {
  under_review: 'سيظهر للعميل أن طلبه قيد المراجعة، وسيصله إشعار بذلك.',
  info_required: 'اكتب للعميل بوضوح المستندات أو البيانات المطلوبة. ستظهر رسالتك في محادثة الطلب ويصله إشعار، وعندما يرد يعود الطلب إلى "تم الاستلام".',
  reviewed: 'يمكنك إضافة ملخص للمراجعة يظهر للعميل في محادثة الطلب (اختياري).',
  completed: 'سيُغلق الطلب: لن يستطيع العميل إرسال رسائل أو مستندات بعد ذلك، وسيصله إشعار بالانتهاء.',
};

/** Confirms one allowed status change; info_required needs a customer-visible message (≥5 chars). */
export function StatusDialog({ transition, currentStatus, requests, onClose, onSubmit }) {
  const required = transition?.value === 'info_required';
  // What is missing is usually a document: the customer is sent to the request's uploads unless the admin picks something else.
  const extras = useReplyExtras(required ? 'documents-upload' : '');
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { message: '' } });

  const submit = handleSubmit(async ({ message }) => {
    setFormError(null);
    const text = message.trim();
    if (!extras.check()) return undefined;
    if (!text && !extras.hasAppointment && extras.target.screen) return setError('message', { type: 'required', message: 'اكتب للعميل رسالة مع الوجهة المختارة' });
    const result = await onSubmit({ status: transition.value, ...(text && { message: text }), ...extras.body() });
    if (result.ok) return onClose();
    if (extras.applyErrors(result.error?.fieldErrors ?? {})) return undefined;
    const rest = applyFieldErrors(result.error, setError, ['message']);
    setFormError(rest[0] ?? result.error?.message ?? 'تعذر تغيير الحالة');
  });

  return (
    <Dialog
      open={Boolean(transition)}
      title={transition ? `تغيير الحالة إلى "${transition.label}"` : ''}
      description={currentStatus ? `الحالة الحالية: ${statusLabel(currentStatus)}` : undefined}
      onClose={onClose}
      busy={isSubmitting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            إلغاء
          </Button>
          <Button type="submit" form="adm-rr-status-form" icon="check" busy={isSubmitting}>
            تأكيد التغيير
          </Button>
        </>
      }>
      <form id="adm-rr-status-form" className="adm-form" onSubmit={submit} noValidate>
        {transition ? <p className="adm-muted">{STATUS_HELP[transition.value] ?? 'هل تريد تأكيد تغيير حالة الطلب؟'}</p> : null}
        {transition ? (
          <TextInput
            multiline
            rows={5}
            label={required ? 'المطلوب من العميل' : transition.value === 'reviewed' ? 'ملخص المراجعة (اختياري)' : 'رسالة للعميل (اختياري)'}
            required={required}
            maxLength={MESSAGE_MAX}
            error={errors.message?.message}
            hint="تظهر هذه الرسالة للعميل."
            {...register('message', {
              validate: (value) => {
                const text = value.trim();
                if (required && text.length < 5) return 'اكتب للعميل ما هي المستندات أو البيانات المطلوبة (5 أحرف على الأقل)';
                if (text.length > MESSAGE_MAX) return `الرسالة يجب ألا تزيد عن ${MESSAGE_MAX} حرف`;
                return true;
              },
            })}
          />
        ) : null}
        {transition ? <ReplyExtrasFields extras={extras} requests={requests} fallback='هذا الطلب' /> : null}
        <FormAlert>{formError}</FormAlert>
      </form>
    </Dialog>
  );
}

// ---------------------------------------------------------------- messages, notes

/** Short text form: an internal note, or (with `requests`) a customer message and what it can carry. */
export function MessageForm({ label, placeholder, submitLabel, icon = 'send', hint, requests, onSubmit }) {
  const extras = useReplyExtras();
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { body: '' } });

  const submit = handleSubmit(async ({ body }) => {
    setFormError(null);
    if (!extras.check()) return undefined;
    const result = await onSubmit(requests ? { body: body.trim(), ...extras.body() } : body.trim());
    if (result.ok) {
      extras.reset();
      return reset();
    }
    if (extras.applyErrors(result.error?.fieldErrors ?? {})) return undefined;
    const rest = applyFieldErrors(result.error, setError, ['body']);
    setFormError(rest[0] ?? result.error?.message ?? 'تعذر الإرسال');
  });

  return (
    <form className="adm-form" onSubmit={submit} noValidate>
      <TextInput
        multiline
        rows={3}
        label={label}
        placeholder={placeholder}
        hint={hint}
        maxLength={MESSAGE_MAX}
        error={errors.body?.message}
        {...register('body', {
          validate: (value) => {
            const text = value.trim();
            if (!text && extras.hasAppointment) return true;
            if (text.length < 2) return 'اكتب نصاً من حرفين على الأقل';
            if (text.length > MESSAGE_MAX) return `النص يجب ألا يزيد عن ${MESSAGE_MAX} حرف`;
            return true;
          },
        })}
      />
      {requests ? <ReplyExtrasFields extras={extras} requests={requests} fallback='هذا الطلب' /> : null}
      <FormAlert>{formError}</FormAlert>
      <div className="adm-row adm-rr-form-actions">
        <Button type="submit" icon={icon} busy={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Conversation or internal notes: author, role, kind badge, time, body and attached documents. */
export function MessageList({ messages, documents, internal = false, emptyTitle, emptyText }) {
  if (!messages.length) return <EmptyState icon={internal ? 'lock' : 'forum'} title={emptyTitle} text={emptyText} />;
  const docNames = new Map((documents ?? []).map((doc) => [doc.id, doc.name]));
  return (
    <ol className="adm-rr-thread">
      {messages.map((message) => {
        const kind = MESSAGE_KINDS[message.kind];
        const fromCustomer = message.authorRole === 'customer';
        return (
          <li key={message.id} className={`adm-rr-msg${fromCustomer ? ' is-customer' : ''}${internal ? ' is-internal' : ''}${message.kind === 'info_request' ? ' is-info' : ''}`}>
            <div className="adm-rr-msg__head">
              <Icon name={internal ? 'lock' : fromCustomer ? 'person' : 'support_agent'} size={18} />
              <strong>{message.authorName || ROLE_LABELS[message.authorRole] || '—'}</strong>
              <span className="adm-muted">{ROLE_LABELS[message.authorRole]}</span>
              {!internal && kind && message.kind !== 'message' ? <Chip tone={kind.tone}>{kind.label}</Chip> : null}
              <time className="adm-muted adm-rr-msg__time" dateTime={message.createdAt}>
                {formatDate(message.createdAt, true)}
              </time>
            </div>
            <p className="adm-rr-msg__body">{message.body}</p>
            <MessageExtras message={message} />
            {message.documentIds?.length ? (
              <div className="adm-row adm-row--wrap">
                {message.documentIds.map((id) => (
                  <Chip key={id} tone="navy" icon="attach_file">
                    {docNames.get(id) ?? 'مستند'}
                  </Chip>
                ))}
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------- DQA files

/** Upload a DQA file: file, kind, name, description, customer availability; shows upload progress. */
export function FileUploadDialog({ open, onClose, onUpload }) {
  const [formError, setFormError] = useState(null);
  const [progress, setProgress] = useState(null);
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { file: null, kind: 'review_report', name: '', description: '', customerVisible: false } });

  const pick = () =>
    chooseFile(ACCEPTED_FILES, (file) => {
      setValue('file', file, { shouldDirty: true });
      clearErrors('file');
      if (!getValues('name').trim()) setValue('name', file.name.replace(/\.[^.]+$/, '').slice(0, 120));
    });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    setProgress(0);
    const result = await onUpload(
      { file: values.file, kind: values.kind, name: values.name.trim(), description: values.description.trim(), customerVisible: values.customerVisible },
      setProgress,
    );
    setProgress(null);
    if (result.ok) return onClose();
    const rest = applyFieldErrors(result.error, setError, ['file', 'kind', 'name', 'description', 'customerVisible']);
    setFormError(rest[0] ?? result.error?.message ?? 'تعذر رفع الملف');
  });

  return (
    <Dialog
      open={open}
      title="رفع ملف من دقة"
      description="تقارير المراجعة وملفات التسليم وعروض الأسعار والمستندات الداعمة لهذا الطلب."
      onClose={onClose}
      busy={isSubmitting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            إلغاء
          </Button>
          <Button type="submit" form="adm-rr-upload-form" icon="cloud_upload" busy={isSubmitting}>
            رفع الملف
          </Button>
        </>
      }>
      <form id="adm-rr-upload-form" className="adm-form" onSubmit={submit} noValidate>
        <Controller
          name="file"
          control={control}
          rules={{ validate: (file) => (file ? true : 'اختر الملف') }}
          render={({ field }) => (
            <div className={`adm-field${errors.file ? ' has-error' : ''}`}>
              <span className="adm-field__label">
                الملف<span className="adm-required" aria-hidden="true"> *</span>
              </span>
              <div className="adm-rr-filepick">
                <Icon name={field.value ? (field.value.type === 'application/pdf' ? 'picture_as_pdf' : 'image') : 'upload_file'} size={24} />
                <div className="adm-rr-filepick__copy">
                  {field.value ? (
                    <>
                      <strong dir="auto">{field.value.name}</strong>
                      <span className="adm-muted" dir="ltr">
                        {formatBytes(field.value.size)}
                      </span>
                    </>
                  ) : (
                    <span className="adm-muted">PDF أو JPG أو PNG</span>
                  )}
                </div>
                <Button variant="secondary" icon="folder_open" onClick={pick} disabled={isSubmitting}>
                  {field.value ? 'تغيير' : 'اختيار ملف'}
                </Button>
              </div>
              {errors.file ? (
                <p className="adm-field__error" role="alert">
                  {errors.file.message}
                </p>
              ) : null}
            </div>
          )}
        />
        <div className="adm-form__grid">
          <SelectInput label="نوع الملف" error={errors.kind?.message} {...register('kind', { required: 'اختر نوع الملف' })}>
            {FILE_KINDS.map((kind) => (
              <option key={kind.value} value={kind.value}>
                {kind.label}
              </option>
            ))}
          </SelectInput>
          <TextInput
            label="اسم الملف"
            required
            maxLength={120}
            error={errors.name?.message}
            {...register('name', { validate: (value) => (value.trim() ? (value.trim().length <= 120 ? true : 'الاسم يجب ألا يزيد عن 120 حرف') : 'اكتب اسم الملف') })}
          />
        </div>
        <TextInput multiline rows={3} label="الوصف (اختياري)" maxLength={1000} error={errors.description?.message} {...register('description', { maxLength: { value: 1000, message: 'الوصف يجب ألا يزيد عن 1000 حرف' } })} />
        <Controller
          name="customerVisible"
          control={control}
          render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} disabled={isSubmitting} label="متاح للعميل" description="يظهر الملف للعميل في التطبيق ويصله إشعار. يمكنك تغيير ذلك لاحقاً." />
          )}
        />
        {progress !== null ? (
          <div className="adm-rr-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="تقدم رفع الملف">
            <span style={{ width: `${progress}%` }} />
            <em>{progress < 100 ? `جارٍ الرفع ${n(progress)}٪` : 'جارٍ الحفظ…'}</em>
          </div>
        ) : null}
        <FormAlert>{formError}</FormAlert>
      </form>
    </Dialog>
  );
}

/** Rename / reclassify / describe a DQA file (only changed fields are sent). */
export function FileEditDialog({ file, onClose, onSave }) {
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: file?.name ?? '', kind: file?.kind ?? 'other', description: file?.description ?? '' } });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const patch = {};
    if (values.name.trim() !== file.name) patch.name = values.name.trim();
    if (values.kind !== file.kind) patch.kind = values.kind;
    const description = values.description.trim();
    if (description !== (file.description ?? '')) patch.description = description || null;
    if (!Object.keys(patch).length) return onClose();
    const result = await onSave(file, patch);
    if (result.ok) return onClose();
    const rest = applyFieldErrors(result.error, setError, ['name', 'kind', 'description']);
    setFormError(rest[0] ?? result.error?.message ?? 'تعذر حفظ التعديلات');
  });

  return (
    <Dialog
      open={Boolean(file)}
      title="تعديل بيانات الملف"
      description={file?.originalName}
      onClose={onClose}
      busy={isSubmitting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            إلغاء
          </Button>
          <Button type="submit" form="adm-rr-file-edit" icon="save" busy={isSubmitting}>
            حفظ
          </Button>
        </>
      }>
      <form id="adm-rr-file-edit" className="adm-form" onSubmit={submit} noValidate>
        <div className="adm-form__grid">
          <TextInput
            label="اسم الملف"
            required
            maxLength={120}
            error={errors.name?.message}
            {...register('name', { validate: (value) => (value.trim() ? (value.trim().length <= 120 ? true : 'الاسم يجب ألا يزيد عن 120 حرف') : 'اكتب اسم الملف') })}
          />
          <SelectInput label="نوع الملف" error={errors.kind?.message} {...register('kind')}>
            {FILE_KINDS.map((kind) => (
              <option key={kind.value} value={kind.value}>
                {kind.label}
              </option>
            ))}
          </SelectInput>
        </div>
        <TextInput multiline rows={3} label="الوصف (اختياري)" maxLength={1000} error={errors.description?.message} {...register('description', { maxLength: { value: 1000, message: 'الوصف يجب ألا يزيد عن 1000 حرف' } })} />
        <FormAlert>{formError}</FormAlert>
      </form>
    </Dialog>
  );
}

/** DQA files of the request: kind, availability switch (PATCH), edit, preview / download. */
export function DqaFilesList({ files, busyKey, onToggle, onEdit, onOpen }) {
  if (!files.length) return <EmptyState icon="cloud_upload" title="لم تُرفع ملفات من دقة بعد" text="ارفع تقرير المراجعة أو ملفات التسليم أو ملف عرض السعر." />;
  return (
    <ul className="adm-rr-files">
      {files.map((file) => (
        <li key={file.id} className="adm-rr-file">
          <span className="adm-rr-file__icon" aria-hidden="true">
            <Icon name={file.extension === 'pdf' ? 'picture_as_pdf' : 'image'} size={22} />
          </span>
          <div className="adm-rr-file__copy">
            <div className="adm-row adm-row--wrap">
              <strong>{file.name}</strong>
              <Chip tone="navy">{file.kindLabel}</Chip>
              {file.customerVisible ? (
                <Chip tone="success" icon="visibility">
                  متاح للعميل
                </Chip>
              ) : (
                <Chip tone="muted" icon="visibility_off">
                  مخفي عن العميل
                </Chip>
              )}
            </div>
            {file.description ? <p className="adm-muted">{file.description}</p> : null}
            <p className="adm-muted">
              <span dir="ltr">
                {file.fileType} • {formatBytes(file.size)}
              </span>{' '}
              • رفعه {file.uploadedBy || '—'} • {formatDate(file.uploadedAt, true)}
              {file.availableAt ? ` • متاح منذ ${formatDate(file.availableAt, true)}` : ''}
            </p>
          </div>
          <div className="adm-rr-file__actions">
            <Switch checked={file.customerVisible} disabled={busyKey === `${file.id}:visible`} onChange={(checked) => onToggle(file, checked)} label="متاح للعميل" />
            <div className="adm-row">
              <IconButton icon="edit" label="تعديل بيانات الملف" onClick={() => onEdit(file)} />
              <IconButton icon="visibility" label="معاينة" disabled={busyKey === `${file.id}:inline`} onClick={() => onOpen(file, 'inline')} />
              <IconButton icon="download" label="تحميل" disabled={busyKey === `${file.id}:attachment`} onClick={() => onOpen(file, 'attachment')} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------- quotations

/** One quotation version (newest first in the list). */
export function OfferCard({ offer, onOpenFile, busyKey }) {
  const fees = offer.governmentFees ?? {};
  return (
    <article className={`adm-rr-offer${offer.status === 'superseded' ? ' is-old' : ''}`}>
      <header className="adm-rr-offer__head">
        <div className="adm-row adm-row--wrap">
          <strong>الإصدار {n(offer.version)}</strong>
          <Chip tone={offerTone(offer)}>{offer.statusLabel}</Chip>
        </div>
        <strong className="adm-rr-offer__amount">{money(offer.amount)}</strong>
      </header>
      <dl className="adm-details">
        <div className="adm-detail">
          <dt>أُرسل في</dt>
          <dd>
            {formatDate(offer.sentAt, true)}
            {offer.sentBy ? ` • ${offer.sentBy}` : ''}
          </dd>
        </div>
        <div className="adm-detail">
          <dt>صالح حتى</dt>
          <dd>{offer.expiresAt ? formatDate(offer.expiresAt, true) : 'بدون تاريخ انتهاء'}</dd>
        </div>
        <div className="adm-detail">
          <dt>الرسوم الحكومية</dt>
          <dd>
            {fees.included ? 'مشمولة في العرض' : 'غير مشمولة'}
            {fees.amount !== null && fees.amount !== undefined ? ` • ${money(fees.amount)}` : ''}
            {fees.note ? <span className="adm-muted"> — {fees.note}</span> : null}
          </dd>
        </div>
        {offer.decision ? (
          <div className="adm-detail">
            <dt>قرار العميل</dt>
            <dd>
              {offer.decision.value === 'accepted' ? 'وافق' : 'رفض'} • {formatDate(offer.decision.at, true)}
              {offer.decision.reason ? <span className="adm-rr-pre"> — السبب: {offer.decision.reason}</span> : null}
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="adm-stack adm-stack--sm">
        <div>
          <p className="adm-field__label">وصف الخدمة ونطاق العمل</p>
          <p className="adm-rr-pre">{offer.scope}</p>
        </div>
        {offer.includedServices?.length ? (
          <div>
            <p className="adm-field__label">الخدمات المشمولة</p>
            <ul className="adm-simple-list">
              {offer.includedServices.map((item, index) => (
                <li key={index}>
                  <Icon name="check" size={18} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {offer.terms ? (
          <div>
            <p className="adm-field__label">الشروط والأحكام</p>
            <p className="adm-rr-pre">{offer.terms}</p>
          </div>
        ) : null}
        {offer.file ? (
          <div className="adm-row adm-row--wrap">
            <Chip tone="navy" icon="attach_file">
              {offer.file.name}
            </Chip>
            <Button variant="ghost" icon="visibility" busy={busyKey === `${offer.file.id}:inline`} onClick={() => onOpenFile(offer.file, 'inline')}>
              معاينة
            </Button>
            <Button variant="ghost" icon="download" busy={busyKey === `${offer.file.id}:attachment`} onClick={() => onOpenFile(offer.file, 'attachment')}>
              تحميل
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

/** Expiry date (YYYY-MM-DD, end of that day) must be in the future. */
function validateExpiry(value) {
  return !value || new Date(`${value}T23:59:59`).getTime() > Date.now() ? true : 'تاريخ انتهاء العرض يجب أن يكون في المستقبل';
}

const toNumber = (value) => (value === '' || value === null || value === undefined ? undefined : Number(value));

/** Local YYYY-MM-DD of today (min of the expiry date picker). */
function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** New quotation version: price, scope, included services, terms, government fees, expiry, optional file. */
export function OfferDialog({ open, files, lastOffer, onClose, onSend }) {
  const [formError, setFormError] = useState(null);
  const [minDate] = useState(todayIso);
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      amount: lastOffer ? String(lastOffer.amount) : '',
      scope: lastOffer?.scope ?? '',
      includedServices: (lastOffer?.includedServices?.length ? lastOffer.includedServices : ['']).map((value) => ({ value })),
      terms: lastOffer?.terms ?? '',
      governmentFees: {
        included: lastOffer?.governmentFees?.included ?? false,
        amount: lastOffer?.governmentFees?.amount !== null && lastOffer?.governmentFees?.amount !== undefined ? String(lastOffer.governmentFees.amount) : '',
        note: lastOffer?.governmentFees?.note ?? '',
      },
      expiresAt: '',
      fileId: '',
    },
  });
  const services = useFieldArray({ control, name: 'includedServices' });
  const fileId = useWatch({ control, name: 'fileId' });
  const selectedFile = files.find((file) => file.id === fileId);

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const body = {
      amount: Number(values.amount),
      currency: 'EGP',
      scope: values.scope.trim(),
      includedServices: values.includedServices.map((item) => item.value.trim()).filter(Boolean),
      governmentFees: { included: values.governmentFees.included },
    };
    if (values.terms.trim()) body.terms = values.terms.trim();
    const feesAmount = toNumber(values.governmentFees.amount);
    if (feesAmount !== undefined) body.governmentFees.amount = feesAmount;
    if (values.governmentFees.note.trim()) body.governmentFees.note = values.governmentFees.note.trim();
    // End of the chosen day (local time).
    if (values.expiresAt) body.expiresAt = new Date(`${values.expiresAt}T23:59:59`).toISOString();
    if (values.fileId) body.fileId = values.fileId;

    const result = await onSend(body);
    if (result.ok) return onClose();
    const rest = applyFieldErrors(result.error, setError, ['amount', 'scope', 'includedServices', 'terms', 'governmentFees', 'expiresAt', 'fileId'], (key) =>
      /^includedServices\.\d+$/.test(key) ? `${key}.value` : key,
    );
    setFormError(rest[0] ?? result.error?.message ?? 'تعذر إرسال عرض السعر');
  });

  const moneyRules = (label) => ({
    validate: (value) => {
      if (value === '' || value === null || value === undefined) return true;
      const number = Number(value);
      if (!Number.isFinite(number)) return `${label} غير صالح`;
      if (number < 0) return `${label} لا يمكن أن يكون سالباً`;
      if (number > 100_000_000) return `${label} كبير جداً`;
      return true;
    },
  });

  return (
    <Dialog
      open={open}
      size="lg"
      title={lastOffer ? `إرسال عرض سعر جديد (الإصدار ${n(lastOffer.version + 1)})` : 'إرسال عرض سعر'}
      description={lastOffer ? 'الإصدارات السابقة تبقى محفوظة، والعرض المفتوح يصبح "تم استبداله بإصدار أحدث".' : 'سيصل العرض للعميل ليوافق عليه أو يرفضه.'}
      onClose={onClose}
      busy={isSubmitting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            إلغاء
          </Button>
          <Button type="submit" form="adm-rr-offer-form" icon="send" busy={isSubmitting}>
            إرسال العرض للعميل
          </Button>
        </>
      }>
      <form id="adm-rr-offer-form" className="adm-form" onSubmit={submit} noValidate>
        <div className="adm-form__grid">
          <TextInput
            label="قيمة العرض (جنيه مصري)"
            required
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            dir="ltr"
            error={errors.amount?.message}
            {...register('amount', { required: 'اكتب قيمة العرض', ...moneyRules('قيمة العرض') })}
          />
          <TextInput label="صالح حتى (اختياري)" type="date" min={minDate} dir="ltr" error={errors.expiresAt?.message} hint="بدون تاريخ: العرض لا ينتهي." {...register('expiresAt', {
            validate: validateExpiry,
          })} />
        </div>
        <TextInput
          multiline
          rows={4}
          label="وصف الخدمة ونطاق العمل"
          required
          maxLength={3000}
          error={errors.scope?.message}
          {...register('scope', {
            validate: (value) => {
              const text = value.trim();
              if (text.length < 5) return 'اكتب وصف الخدمة ونطاق العمل';
              if (text.length > 3000) return 'النص يجب ألا يزيد عن 3000 حرف';
              return true;
            },
          })}
        />

        <fieldset className="adm-fieldset">
          <legend className="adm-field__label">الخدمات المشمولة</legend>
          {services.fields.map((field, index) => (
            <div key={field.id} className="adm-rr-entry">
              <TextInput
                aria-label={`البند ${index + 1}`}
                placeholder="مثال: إعداد الإقرار الضريبي السنوي"
                maxLength={200}
                error={errors.includedServices?.[index]?.value?.message}
                {...register(`includedServices.${index}.value`, { maxLength: { value: 200, message: 'البند يجب ألا يزيد عن 200 حرف' } })}
              />
              <IconButton icon="delete" variant="danger" label="حذف البند" onClick={() => services.remove(index)} disabled={services.fields.length === 1} />
            </div>
          ))}
          <div>
            <Button variant="ghost" icon="add" onClick={() => services.append({ value: '' })} disabled={services.fields.length >= 30}>
              إضافة بند
            </Button>
          </div>
        </fieldset>

        <TextInput multiline rows={3} label="الشروط والأحكام (اختياري)" maxLength={3000} error={errors.terms?.message} {...register('terms', { maxLength: { value: 3000, message: 'النص يجب ألا يزيد عن 3000 حرف' } })} />

        <fieldset className="adm-fieldset adm-rr-fees">
          <legend className="adm-field__label">الرسوم الحكومية</legend>
          <Controller
            name="governmentFees.included"
            control={control}
            render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="الرسوم الحكومية مشمولة في قيمة العرض" />}
          />
          <div className="adm-form__grid">
            <TextInput
              label="قيمة الرسوم الحكومية (اختياري)"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              dir="ltr"
              error={errors.governmentFees?.amount?.message}
              {...register('governmentFees.amount', moneyRules('الرسوم الحكومية'))}
            />
            <TextInput label="ملاحظة عن الرسوم (اختياري)" maxLength={500} error={errors.governmentFees?.note?.message} {...register('governmentFees.note', { maxLength: { value: 500, message: 'الملاحظة يجب ألا تزيد عن 500 حرف' } })} />
          </div>
        </fieldset>

        <SelectInput
          label="ملف عرض السعر (اختياري)"
          error={errors.fileId?.message}
          hint={selectedFile && !selectedFile.customerVisible ? 'سيصبح هذا الملف متاحاً للعميل مع العرض.' : files.length ? 'من ملفات دقة المرفوعة لهذا الطلب.' : 'ارفع الملف أولاً من قسم "ملفات دقة" ليظهر هنا.'}
          {...register('fileId')}>
          <option value="">بدون ملف</option>
          {files.map((file) => (
            <option key={file.id} value={file.id}>
              {file.name} — {file.kindLabel}
              {file.customerVisible ? '' : ' (مخفي حالياً)'}
            </option>
          ))}
        </SelectInput>
        <FormAlert>{formError}</FormAlert>
      </form>
    </Dialog>
  );
}

// ---------------------------------------------------------------- reviewer, timeline

/** Assigned reviewer: any admin account, or none. */
export function AssignForm({ reviewers, current, onAssign }) {
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { isSubmitting },
  } = useForm({ values: { adminId: current?.id ?? '' } });
  const selected = useWatch({ control, name: 'adminId' });

  const submit = handleSubmit(async ({ adminId }) => {
    setFormError(null);
    const result = await onAssign(adminId || null);
    if (!result.ok) setFormError(result.error?.fieldErrors?.adminId ?? result.error?.message ?? 'تعذر حفظ المراجع');
  });

  const unchanged = (selected || '') === (current?.id ?? '');
  const known = !current || reviewers.some((r) => r.id === current.id);
  return (
    <form className="adm-form" onSubmit={submit} noValidate>
      <SelectInput label="المراجع المسؤول" {...register('adminId')}>
        <option value="">بدون مراجع</option>
        {!known ? <option value={current.id}>{current.name || 'مراجع'}</option> : null}
        {reviewers.map((reviewer) => (
          <option key={reviewer.id} value={reviewer.id}>
            {reviewer.name || reviewer.email}
          </option>
        ))}
      </SelectInput>
      <FormAlert>{formError}</FormAlert>
      <div className="adm-row adm-rr-form-actions">
        <Button type="submit" variant="secondary" icon={selected ? 'person_add' : 'person_off'} busy={isSubmitting} disabled={unchanged}>
          {selected ? 'حفظ المراجع' : 'إلغاء الإسناد'}
        </Button>
      </div>
    </form>
  );
}

/** Audit trail (newest first): description, actor, time. */
export function Timeline({ events }) {
  if (!events.length) return <EmptyState icon="history" title="لا توجد أحداث بعد" />;
  return (
    <ol className="adm-rr-timeline">
      {events.map((event) => (
        <li key={event.id} className={event.type === 'internal_note' || event.type === 'assigned' || event.type === 'file_uploaded' || event.type === 'file_updated' ? 'is-internal' : ''}>
          <span className="adm-rr-timeline__icon" aria-hidden="true">
            <Icon name={EVENT_ICONS[event.type] ?? 'history'} size={16} />
          </span>
          <div className="adm-rr-timeline__copy">
            <span>{describeEvent(event)}</span>
            <span className="adm-muted">
              {event.actorName || ROLE_LABELS[event.actorRole] || '—'} ({ROLE_LABELS[event.actorRole] ?? event.actorRole}) •{' '}
              <time dateTime={event.at}>{formatDate(event.at, true)}</time>
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
