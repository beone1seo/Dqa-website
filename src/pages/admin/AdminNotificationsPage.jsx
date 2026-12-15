import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';

import { AdminInput, AdminSelect } from '../../components/ui/AdminFields.jsx';
import { adminApi } from '../../api/admin/index.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { DestinationPicker, LengthCounter, StatTile, StatusChip, UserPicker } from './components/CampaignParts.jsx';
import { describeDestination, EMPTY_DESTINATION, fromApiDestination, isSafeHttpsUrl, PLATFORM_OPTIONS, platformLabel, toApiDestination, usePageTitles, useServiceSlugPaths } from './components/campaign-utils.js';
import { Button, DetailsSkeleton, Dialog, EmptyState, ErrorState, SelectInput, TableSkeleton, TextInput } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';

/**
 * "إدارة الإشعارات": compose an announcement, save it as a draft, then send it after a
 * confirmation step ("إرسال الإشعار"). Saving never sends. The server sends in the background:
 * every recipient gets an inbox entry; push goes to the devices of the selected platform(s) of
 * users who kept push enabled. The history shows what the push services accepted or rejected;
 * they do not confirm that a notification was displayed, so nothing here says "delivered".
 */

const DEFAULT_LIMITS = { title: { min: 3, max: 120, recommended: 65 }, body: { min: 3, max: 500, recommended: 180 } };
const ACTIVE = new Set(['queued', 'sending']);

const newRequestKey = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;

const emptyForm = () => ({
  id: null,
  requestKey: newRequestKey(),
  title: '',
  body: '',
  platform: 'both',
  audienceType: 'all',
  user: null,
  webDestination: { ...EMPTY_DESTINATION },
  appMode: 'same',
  appDestination: { ...EMPTY_DESTINATION },
});

function formFromCampaign(campaign) {
  return {
    id: campaign.id,
    requestKey: newRequestKey(),
    title: campaign.title,
    body: campaign.body,
    platform: campaign.platform,
    audienceType: campaign.audience.type,
    user: campaign.audience.user,
    webDestination: fromApiDestination(campaign.webDestination),
    appMode: campaign.appDestination ? 'custom' : 'same',
    appDestination: fromApiDestination(campaign.appDestination),
  };
}

const usesWeb = (platform) => platform !== 'mobile';
const usesApp = (platform) => platform !== 'web';

/** Request body: only the destinations of the selected platform(s). */
function toBody(form) {
  const web = usesWeb(form.platform) ? toApiDestination(form.webDestination) : null;
  let app = null;
  if (form.platform === 'mobile') app = toApiDestination(form.appDestination);
  else if (form.platform === 'both' && form.appMode === 'custom') app = toApiDestination(form.appDestination);
  return {
    title: form.title.trim(),
    body: form.body.trim(),
    platform: form.platform,
    audience: form.audienceType === 'user' ? { type: 'user', email: form.user?.email ?? '' } : { type: 'all' },
    webDestination: web,
    appDestination: app,
  };
}

function destinationError(value) {
  if (value.screen === 'service' && !value.serviceId && !value.path) return 'اختر الخدمة';
  if (value.screen === 'page' && !value.pageKey) return 'اختر الصفحة';
  if (value.screen === 'link' && !isSafeHttpsUrl(value.url.trim())) return 'أدخل رابطاً كاملاً يبدأ بـ https://';
  return null;
}

function validate(form, limits) {
  const errors = {};
  const title = form.title.trim();
  const body = form.body.trim();
  if (title.length < limits.title.min) errors.title = 'عنوان الإشعار مطلوب';
  else if (title.length > limits.title.max) errors.title = `يجب ألا يزيد العنوان عن ${limits.title.max} حرفاً`;
  if (body.length < limits.body.min) errors.body = 'نص الإشعار مطلوب';
  else if (body.length > limits.body.max) errors.body = `يجب ألا يزيد النص عن ${limits.body.max} حرفاً`;
  if (form.audienceType === 'user' && !form.user) errors.user = 'اختر المستخدم';
  if (usesWeb(form.platform)) {
    const e = destinationError(form.webDestination);
    if (e) errors.webDestination = e;
  }
  if (form.platform === 'mobile' || (form.platform === 'both' && form.appMode === 'custom')) {
    const e = destinationError(form.appDestination);
    if (e) errors.appDestination = e;
  }
  return errors;
}

/** Server field errors -> form field names. */
function mapServerErrors(fieldErrors = {}) {
  const errors = {};
  for (const [key, message] of Object.entries(fieldErrors)) {
    if (key.startsWith('audience')) errors.user = message;
    else if (key.startsWith('webDestination')) errors.webDestination = message;
    else if (key.startsWith('appDestination')) errors.appDestination = message;
    else if (key === 'title' || key === 'body') errors[key] = message;
  }
  return errors;
}

const audienceText = (campaign) =>
  campaign.audience.type === 'all' ? 'جميع المستخدمين (الحسابات المؤكدة)' : campaign.audience.user ? `${campaign.audience.user.fullName} (${campaign.audience.user.email})` : 'مستخدم محدد (لم يعد موجوداً)';

// ---------------------------------------------------------------- composer
function Composer({ form, setForm, limits, channels, servicePaths, onSaved, onSend, toast }) {
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(null);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const onText = (key) => (event) => set(key)(event.target.value);

  /** Creates or updates the draft; returns the saved campaign. */
  const saveDraft = async () => {
    const body = toBody(form);
    if (form.id) return (await adminApi.updateCampaign(form.id, body)).campaign;
    return (await adminApi.createCampaign({ ...body, requestKey: form.requestKey })).campaign;
  };

  const run = async (mode) => {
    const found = validate(form, limits);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error('راجع الحقول المظللة');
      return;
    }
    setSaving(mode);
    try {
      const campaign = await saveDraft();
      setForm((f) => ({ ...f, id: campaign.id }));
      onSaved(campaign);
      if (mode === 'draft') toast.success('تم حفظ المسودة. لم يُرسل أي إشعار.');
      else onSend(campaign);
    } catch (error) {
      setErrors(mapServerErrors(error?.fieldErrors));
      toast.error(error?.message || 'تعذر حفظ الإشعار');
    } finally {
      setSaving(null);
    }
  };

  const webDisabled = usesWeb(form.platform) && channels && channels.web === false;

  return (
    <section className="adm-card adm-stack" aria-labelledby="camp-compose-title">
      <div className="adm-card__head">
        <h2 id="camp-compose-title" className="adm-card__title">
          {form.id ? 'تعديل المسودة' : 'إشعار جديد'}
        </h2>
        {form.id ? (
          <Button variant="ghost" icon="add" onClick={() => setForm(emptyForm())} disabled={Boolean(saving)}>
            إشعار جديد
          </Button>
        ) : null}
      </div>

      <div className="adm-two-col">
        <div className="adm-stack">
          <div className="adm-field-with-counter">
            <TextInput label="عنوان الإشعار" required value={form.title} onChange={onText('title')} error={errors.title} maxLength={limits.title.max} />
            <LengthCounter value={form.title} max={limits.title.max} recommended={limits.title.recommended} />
          </div>
          <div className="adm-field-with-counter">
            <TextInput
              label="نص الإشعار"
              required
              multiline
              rows={4}
              hint={`يُفضّل ألا يزيد عن ${limits.body.recommended.toLocaleString('ar-EG')} حرفاً ليظهر كاملاً في الإشعار الفوري.`}
              value={form.body}
              onChange={onText('body')}
              error={errors.body}
              maxLength={limits.body.max}
            />
            <LengthCounter value={form.body} max={limits.body.max} recommended={limits.body.recommended} />
          </div>

          <fieldset className="adm-fieldset">
            <legend className="adm-field__label">المنصة</legend>
            <div className="adm-segmented" role="radiogroup" aria-label="المنصة">
              {PLATFORM_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={form.platform === option.value}
                  className={`adm-segmented__item${form.platform === option.value ? ' is-active' : ''}`}
                  onClick={() => set('platform')(option.value)}>
                  <Icon name={option.icon} size={16} />
                  {option.label}
                </button>
              ))}
            </div>
            <p className="adm-muted">يظهر الإشعار في صندوق الإشعارات على المنصة المختارة فقط، ويُرسل فورياً لأجهزتها المسجلة.</p>
            {webDisabled ? (
              <p className="adm-alert">
                <Icon name="warning" size={18} />
                الإشعارات الفورية للموقع غير مُعدّة على الخادم: سيظهر الإشعار في صندوق الإشعارات على الموقع فقط.
              </p>
            ) : null}
          </fieldset>

          <fieldset className="adm-fieldset">
            <legend className="adm-field__label">المستلمون</legend>
            <div className="adm-segmented" role="radiogroup" aria-label="المستلمون">
              {[
                { value: 'all', label: 'جميع المستخدمين', icon: 'groups' },
                { value: 'user', label: 'مستخدم محدد', icon: 'person' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={form.audienceType === option.value}
                  className={`adm-segmented__item${form.audienceType === option.value ? ' is-active' : ''}`}
                  onClick={() => set('audienceType')(option.value)}>
                  <Icon name={option.icon} size={16} />
                  {option.label}
                </button>
              ))}
            </div>
            {form.audienceType === 'all' ? <p className="adm-muted">كل الحسابات التي أكدت بريدها الإلكتروني.</p> : <UserPicker value={form.user} onChange={set('user')} error={errors.user} />}
          </fieldset>

          {usesWeb(form.platform) ? (
            <DestinationPicker
              label="عند الضغط على الإشعار في الموقع"
              value={form.webDestination}
              onChange={set('webDestination')}
              servicePaths={servicePaths}
              error={errors.webDestination}
            />
          ) : null}

          {form.platform === 'both' ? (
            <SelectInput label="عند الضغط على الإشعار في التطبيق" value={form.appMode} onChange={onText('appMode')}>
              <option value="same">نفس وجهة الموقع</option>
              <option value="custom">وجهة مختلفة في التطبيق</option>
            </SelectInput>
          ) : null}
          {form.platform === 'mobile' || (form.platform === 'both' && form.appMode === 'custom') ? (
            <DestinationPicker
              label={form.platform === 'mobile' ? 'عند الضغط على الإشعار في التطبيق' : 'وجهة التطبيق'}
              value={form.appDestination}
              onChange={set('appDestination')}
              servicePaths={servicePaths}
              error={errors.appDestination}
            />
          ) : null}
        </div>

        <aside className="adm-stack">
          <span className="adm-preview__label">معاينة</span>
          <div className="adm-push-preview" aria-label="معاينة الإشعار">
            <span className="adm-push-preview__app">
              <Icon name="notifications" size={16} />
              دقة
            </span>
            <span className="adm-push-preview__title">{form.title.trim() || 'عنوان الإشعار'}</span>
            <span className="adm-push-preview__body">{form.body.trim() || 'نص الإشعار يظهر هنا.'}</span>
          </div>
          <p className="adm-muted">
            الحفظ كمسودة لا يرسل أي شيء. الإرسال يبدأ فقط بعد الضغط على "إرسال الإشعار" وتأكيد المنصة والمستلمين.
          </p>
        </aside>
      </div>

      <div className="adm-sticky-actions adm-row">
        <Button variant="secondary" icon="save" busy={saving === 'draft'} disabled={Boolean(saving)} onClick={() => run('draft')}>
          حفظ كمسودة
        </Button>
        <Button icon="send" busy={saving === 'send'} disabled={Boolean(saving)} onClick={() => run('send')}>
          إرسال الإشعار
        </Button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- confirmation
function ConfirmSendDialog({ campaign, channels, servicePaths, onClose, onSent, toast }) {
  const pageTitles = usePageTitles();
  const [sending, setSending] = useState(false);
  // The last failure, shown only while the same campaign is being confirmed (another one starts clean).
  const [failure, setFailure] = useState(null);
  const error = failure && failure.campaign === campaign ? failure.message : null;
  const setError = (message) => setFailure(message ? { campaign, message } : null);
  if (!campaign) return null;

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const result = await adminApi.sendCampaign(campaign.id, { confirm: true, platform: campaign.platform, audience: campaign.audience.type });
      toast.success(result.alreadySent ? 'تم إرسال هذا الإشعار من قبل، لم يُرسل مرة أخرى.' : 'بدأ إرسال الإشعار. تابع النتيجة في السجل.');
      onSent(result.campaign);
    } catch (err) {
      setError(err?.message || 'تعذر بدء الإرسال');
    } finally {
      setSending(false);
    }
  };

  const webDest = usesWeb(campaign.platform) ? describeDestination(campaign.webDestination, servicePaths, pageTitles) : null;
  const appDest = usesApp(campaign.platform) ? describeDestination(campaign.appDestination ?? campaign.webDestination, servicePaths, pageTitles) : null;

  return (
    <Dialog
      open
      title={campaign.status === 'failed' ? 'استئناف إرسال الإشعار؟' : 'تأكيد إرسال الإشعار'}
      description="راجع البيانات. لا يمكن التراجع بعد الإرسال."
      onClose={onClose}
      busy={sending}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={sending}>
            إلغاء
          </Button>
          <Button icon="send" busy={sending} onClick={send}>
            {campaign.status === 'failed' ? 'استئناف الإرسال' : 'إرسال الإشعار'}
          </Button>
        </>
      }>
      <div className="adm-stack">
        <div className="adm-push-preview">
          <span className="adm-push-preview__title">{campaign.title}</span>
          <span className="adm-push-preview__body">{campaign.body}</span>
        </div>
        <dl className="adm-details">
          <dt>المنصة</dt>
          <dd>
            <strong>{platformLabel(campaign.platform)}</strong>
          </dd>
          <dt>المستلمون</dt>
          <dd>
            <strong>{audienceText(campaign)}</strong>
          </dd>
          {webDest ? (
            <>
              <dt>الوجهة في الموقع</dt>
              <dd>{webDest}</dd>
            </>
          ) : null}
          {appDest ? (
            <>
              <dt>الوجهة في التطبيق</dt>
              <dd>{appDest}</dd>
            </>
          ) : null}
        </dl>
        {campaign.audience.type === 'all' ? (
          <p className="adm-alert">
            <Icon name="campaign" size={18} />
            سيصل الإشعار لكل المستخدمين على {platformLabel(campaign.platform)}.
          </p>
        ) : null}
        {usesWeb(campaign.platform) && channels?.web === false ? <p className="adm-muted">إشعارات الموقع الفورية غير مُعدّة: سيُضاف لصندوق الإشعارات فقط.</p> : null}
        <p className="adm-muted">من أوقف الإشعارات الفورية سيجده في صندوق الإشعارات فقط.</p>
        {error ? (
          <p className="adm-alert" role="alert">
            <Icon name="error" size={18} />
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

// ---------------------------------------------------------------- details
function CampaignDetailsDialog({ id, servicePaths, onClose, onEdit, onResume, onDeleted, toast }) {
  const pageTitles = usePageTitles();
  // Results carry the id they were loaded for: another id shows "loading" until its own data arrive.
  const [loaded, setLoaded] = useState({ id: null, status: 'loading', campaign: null, error: null });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    if (!id) return undefined;
    let active = true;
    adminApi
      .campaign(id)
      .then((data) => active && setLoaded({ id, status: 'success', campaign: data.campaign, error: null }))
      .catch((error) => active && setLoaded((s) => ({ id, status: 'error', campaign: s.id === id ? s.campaign : null, error })));
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => load(), [load]);
  const state = loaded.id === id ? loaded : { id, status: 'loading', campaign: null, error: null };

  // Live progress while the background sender works.
  const status = state.campaign?.status;
  useEffect(() => {
    if (!ACTIVE.has(status)) return undefined;
    const timer = window.setInterval(load, 4000);
    return () => window.clearInterval(timer);
  }, [status, load]);

  if (!id) return null;
  const c = state.campaign;

  const remove = async () => {
    setDeleting(true);
    try {
      await adminApi.deleteCampaign(id);
      toast.success('تم حذف المسودة');
      onDeleted();
    } catch (error) {
      toast.error(error?.message || 'تعذر الحذف');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const pushTotal = c ? c.stats.web.accepted + c.stats.mobile.accepted : 0;
  const failedTotal = c ? c.stats.web.failed + c.stats.mobile.failed : 0;

  return (
    <Dialog
      open
      size="lg"
      title={c ? c.title : 'تفاصيل الإشعار'}
      onClose={onClose}
      footer={
        c ? (
          <>
            {c.status === 'draft' ? (
              <>
                <Button variant="ghost" icon="delete" onClick={() => setConfirmDelete(true)}>
                  حذف
                </Button>
                <Button variant="secondary" icon="edit" onClick={() => onEdit(c)}>
                  تعديل
                </Button>
                <Button icon="send" onClick={() => onResume(c)}>
                  إرسال الإشعار
                </Button>
              </>
            ) : null}
            {c.status === 'failed' ? (
              <Button icon="replay" onClick={() => onResume(c)}>
                استئناف الإرسال
              </Button>
            ) : null}
            <Button variant="ghost" onClick={onClose}>
              إغلاق
            </Button>
          </>
        ) : null
      }>
      {state.status === 'loading' && !c ? <DetailsSkeleton label="جارٍ تحميل الإشعار" /> : null}
      {state.status === 'error' && !c ? <ErrorState error={state.error} onRetry={load} /> : null}
      {c ? (
        <div className="adm-stack">
          <div className="adm-row adm-row--wrap">
            <StatusChip status={c.status} />
            {ACTIVE.has(c.status) ? <span className="adm-muted">يتم التحديث تلقائياً…</span> : null}
          </div>
          <p className="adm-camp-body">{c.body}</p>
          <dl className="adm-details">
            <dt>المنصة</dt>
            <dd>{platformLabel(c.platform)}</dd>
            <dt>المستلمون</dt>
            <dd>{audienceText(c)}</dd>
            {usesWeb(c.platform) ? (
              <>
                <dt>الوجهة في الموقع</dt>
                <dd>{describeDestination(c.webDestination, servicePaths, pageTitles)}</dd>
              </>
            ) : null}
            {usesApp(c.platform) ? (
              <>
                <dt>الوجهة في التطبيق</dt>
                <dd>{describeDestination(c.appDestination ?? c.webDestination, servicePaths, pageTitles)}</dd>
              </>
            ) : null}
            <dt>أنشأه</dt>
            <dd>{c.createdBy ? `${c.createdBy.fullName} · ${formatDate(c.createdAt, true)}` : formatDate(c.createdAt, true)}</dd>
            {c.sentBy ? (
              <>
                <dt>أرسله</dt>
                <dd>{`${c.sentBy.fullName} · ${formatDate(c.queuedAt, true)}`}</dd>
              </>
            ) : null}
            {c.completedAt ? (
              <>
                <dt>اكتمل</dt>
                <dd>{formatDate(c.completedAt, true)}</dd>
              </>
            ) : null}
          </dl>
          {c.lastError ? (
            <p className="adm-alert" role="alert">
              <Icon name="error" size={18} />
              {c.lastError}
            </p>
          ) : null}

          {c.status !== 'draft' ? (
            <>
              <h3 className="adm-card__title">ملخص الإرسال</h3>
              <div className="adm-camp-stats">
                <StatTile label="المستخدمون المستهدفون" value={c.stats.targeted} />
                <StatTile label="أُضيف لصندوق الإشعارات" value={c.stats.inboxCreated} tone="success" />
                <StatTile label="قبلته خدمة الإشعارات الفورية" value={pushTotal} tone="navy" note="لا يعني تأكيد ظهوره على الجهاز" />
                <StatTile label="فشل الإرسال الفوري" value={failedTotal} tone={failedTotal ? 'danger' : ''} />
              </div>
              <div className="adm-table-wrap">
                <table className="adm-table adm-table--compact">
                  <thead>
                    <tr>
                      <th scope="col">القناة</th>
                      <th scope="col">مقبول</th>
                      <th scope="col">فشل</th>
                      <th scope="col">غير متاح</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usesWeb(c.platform) ? (
                      <tr>
                        <td>متصفحات الموقع</td>
                        <td>{c.stats.web.accepted.toLocaleString('ar-EG')}</td>
                        <td>{c.stats.web.failed.toLocaleString('ar-EG')}</td>
                        <td>{c.stats.web.unavailable.toLocaleString('ar-EG')}</td>
                      </tr>
                    ) : null}
                    {usesApp(c.platform) ? (
                      <tr>
                        <td>أجهزة التطبيق</td>
                        <td>{c.stats.mobile.accepted.toLocaleString('ar-EG')}</td>
                        <td>{c.stats.mobile.failed.toLocaleString('ar-EG')}</td>
                        <td>{c.stats.mobile.unavailable.toLocaleString('ar-EG')}</td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <ul className="adm-simple-list">
                <li>أوقفوا الإشعارات الفورية (صندوق الإشعارات فقط): {c.stats.pushDisabled.toLocaleString('ar-EG')}</li>
                <li>بدون جهاز مسجل على المنصة المختارة: {c.stats.noDevices.toLocaleString('ar-EG')}</li>
                {c.stats.duplicates ? <li>استلموه من قبل (لم يتكرر): {c.stats.duplicates.toLocaleString('ar-EG')}</li> : null}
              </ul>
              <p className="adm-muted">
                "مقبول" يعني أن خدمة الإشعارات (Web Push / Expo) استلمت الإشعار. "غير متاح" يعني أن القناة غير مُعدّة على الخادم. لا تؤكد هذه الخدمات ظهور
                الإشعار على الجهاز.
              </p>
            </>
          ) : (
            <p className="adm-muted">مسودة: لم يُرسل أي شيء بعد.</p>
          )}
        </div>
      ) : null}

      <Dialog
        open={confirmDelete}
        title="حذف المسودة؟"
        onClose={() => setConfirmDelete(false)}
        busy={deleting}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              إلغاء
            </Button>
            <Button variant="danger" busy={deleting} onClick={remove}>
              حذف
            </Button>
          </>
        }>
        <p className="adm-muted">{c?.title}</p>
      </Dialog>
    </Dialog>
  );
}

// ---------------------------------------------------------------- history
function History({ refreshKey, onOpen }) {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search.trim());
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(() => {
    const params = { page, limit: 10 };
    if (deferredSearch) params.search = deferredSearch;
    if (status) params.status = status;
    let active = true;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    adminApi
      .campaigns(params)
      .then((data) => active && setState({ status: 'success', data, error: null }))
      .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
    return () => {
      active = false;
    };
  }, [page, deferredSearch, status]);

  useEffect(() => {
    let cancel;
    const timer = window.setTimeout(() => {
      cancel = load();
    }, 200);
    return () => {
      window.clearTimeout(timer);
      cancel?.();
    };
  }, [load, refreshKey]);

  const hasActive = state.data?.items?.some((item) => ACTIVE.has(item.status));
  useEffect(() => {
    if (!hasActive) return undefined;
    const timer = window.setInterval(load, 5000);
    return () => window.clearInterval(timer);
  }, [hasActive, load]);

  const data = state.data;

  return (
    <section className="adm-stack" aria-labelledby="camp-history-title">
      <h2 id="camp-history-title" className="adm-card__title">
        سجل الإشعارات
      </h2>
      <div className="adm-toolbar">
        <div className="adm-search">
          <Icon name="search" size={20} />
          <AdminInput
            type="search"
            placeholder="ابحث في العنوان أو النص…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="ابحث في الإشعارات"
          />
        </div>
        <AdminSelect size="sm"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="الحالة">
          <option value="">كل الحالات</option>
          <option value="draft">مسودة</option>
          <option value="queued">في انتظار الإرسال</option>
          <option value="sending">جارٍ الإرسال</option>
          <option value="sent">اكتمل الإرسال</option>
          <option value="failed">متوقف</option>
        </AdminSelect>
      </div>

      {state.status === 'loading' && !data ? (
        <TableSkeleton label="جارٍ تحميل الإشعارات" columns={['الإشعار', 'التاريخ', 'بواسطة', 'المنصة', 'المستلمون', 'النتيجة', 'الحالة']} />
      ) : null}
      {state.status === 'error' && !data ? <ErrorState error={state.error} onRetry={load} /> : null}
      {data ? (
        data.items.length === 0 ? (
          <EmptyState icon="notifications_off" title="لا توجد إشعارات" text={search || status ? 'غيّر البحث أو الفلتر.' : 'الإشعارات التي تنشئها تظهر هنا.'} />
        ) : (
          <div className={`adm-card adm-card--flush${state.status === 'loading' ? ' is-loading' : ''}`}>
            <div className="adm-table-wrap">
              <table className="adm-table adm-table--cards">
                <thead>
                  <tr>
                    <th scope="col">الإشعار</th>
                    <th scope="col">التاريخ</th>
                    <th scope="col">بواسطة</th>
                    <th scope="col">المنصة</th>
                    <th scope="col">المستلمون</th>
                    <th scope="col">النتيجة</th>
                    <th scope="col">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.id} onClick={() => onOpen(c.id)}>
                      <td>
                        <button
                          type="button"
                          className="adm-camp-row"
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpen(c.id);
                          }}>
                          <span className="adm-table__name">{c.title}</span>
                          <span className="adm-camp-row__body">{c.body}</span>
                        </button>
                      </td>
                      <td data-label="التاريخ">{formatDate(c.queuedAt ?? c.createdAt, true)}</td>
                      <td data-label="بواسطة">{c.sentBy?.fullName ?? c.createdBy?.fullName ?? '—'}</td>
                      <td data-label="المنصة">{platformLabel(c.platform)}</td>
                      <td data-label="المستلمون">{c.audience.type === 'all' ? 'الجميع' : c.audience.user?.fullName ?? 'مستخدم محدد'}</td>
                      <td data-label="النتيجة">
                        {c.status === 'draft' ? (
                          '—'
                        ) : (
                          <span className="adm-muted">
                            {c.stats.inboxCreated.toLocaleString('ar-EG')} صندوق · {(c.stats.web.accepted + c.stats.mobile.accepted).toLocaleString('ar-EG')} مقبول
                            {c.stats.web.failed + c.stats.mobile.failed ? ` · ${(c.stats.web.failed + c.stats.mobile.failed).toLocaleString('ar-EG')} فشل` : ''}
                          </span>
                        )}
                      </td>
                      <td data-label="الحالة">
                        <StatusChip status={c.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="adm-pagination">
              <span className="adm-muted">
                صفحة {data.page.toLocaleString('ar-EG')} من {data.totalPages.toLocaleString('ar-EG')} · {data.total.toLocaleString('ar-EG')} إشعار
              </span>
              <div className="adm-row">
                <Button variant="ghost" icon="chevron_left" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.page <= 1}>
                  السابق
                </Button>
                <Button variant="ghost" onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))} disabled={data.page >= data.totalPages}>
                  التالي
                  <Icon name="chevron_right" size={18} />
                </Button>
              </div>
            </div>
          </div>
        )
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------- page
export default function AdminNotificationsPage() {
  const toast = useToast();
  const [config, setConfig] = useState(null);
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [confirming, setConfirming] = useState(null);
  const [detailsId, setDetailsId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [tab, setTab] = useState('compose');
  const servicePaths = useServiceSlugPaths(services);

  useEffect(() => {
    adminApi
      .campaignConfig()
      .then(setConfig)
      .catch(() => setConfig(null));
    adminApi
      .services()
      .then((data) => setServices(data.services ?? []))
      .catch(() => setServices([]));
  }, []);

  const limits = useMemo(() => config?.limits ?? DEFAULT_LIMITS, [config]);
  const refresh = () => setRefreshKey((k) => k + 1);

  return (
    <AdminLayout title="إدارة الإشعارات" subtitle="إرسال إشعارات لمستخدمي الموقع والتطبيق ومتابعة نتيجتها">
      <div className="adm-stack">
        <div className="adm-tabs" role="tablist" aria-label="إدارة الإشعارات">
          {[
            { id: 'compose', label: form.id ? 'تعديل المسودة' : 'إشعار جديد', icon: 'edit_square' },
            { id: 'history', label: 'السجل', icon: 'history' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`adm-tabs__tab${tab === t.id ? ' is-active' : ''}`}
              onClick={() => setTab(t.id)}>
              <Icon name={t.icon} size={18} />
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'compose' ? (
          <Composer
            form={form}
            setForm={setForm}
            limits={limits}
            channels={config?.channels}
            servicePaths={servicePaths}
            toast={toast}
            onSaved={refresh}
            onSend={(campaign) => setConfirming(campaign)}
          />
        ) : (
          <History refreshKey={refreshKey} onOpen={setDetailsId} />
        )}
      </div>

      <ConfirmSendDialog
        campaign={confirming}
        channels={config?.channels}
        servicePaths={servicePaths}
        toast={toast}
        onClose={() => setConfirming(null)}
        onSent={(campaign) => {
          setConfirming(null);
          setForm(emptyForm());
          refresh();
          setTab('history');
          setDetailsId(campaign.id);
        }}
      />

      {detailsId ? (
        <CampaignDetailsDialog
          id={detailsId}
          servicePaths={servicePaths}
          toast={toast}
          onClose={() => setDetailsId(null)}
          onEdit={(campaign) => {
            setForm(formFromCampaign(campaign));
            setDetailsId(null);
            setTab('compose');
          }}
          onResume={(campaign) => {
            setDetailsId(null);
            setConfirming(campaign);
          }}
          onDeleted={() => {
            setDetailsId(null);
            if (form.id === detailsId) setForm(emptyForm());
            refresh();
          }}
        />
      ) : null}
      {toast.element}
    </AdminLayout>
  );
}
