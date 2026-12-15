import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { CONTACT_MESSAGE_MAX } from '../../utils/contact-schemas.js';
import { Button, CardsSkeleton, Chip, DetailsSkeleton, Dialog, EmptyState, ErrorState, SelectInput, TextInput } from './components/AdminUi.jsx';
import { apiFieldErrors, formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';
import { MessageExtras, ReplyExtrasFields } from './components/ReplyExtras.jsx';
import { useReplyExtras } from './components/useReplyExtras.js';
import { CONTACT_STATUSES, contactStatusTone } from './contactLabels.js';
import { displayPhone } from './reviewRequestLabels.js';

const PLATFORMS = { web: 'الموقع', mobile: 'التطبيق' };
const EMAIL_DELIVERY = {
  sent: { tone: 'success', label: 'أُرسل للبريد الإلكتروني' },
  failed: { tone: 'orange', label: 'تعذر إرسال البريد' },
  none: { tone: 'muted', label: 'لم يُرسل للعميل' },
};
const REPLY_HINTS = {
  in_app: 'يصل الرد للعميل في حسابه مع إشعار يفتح هذه المحادثة.',
  email: 'العميل زائر بدون حساب: يُرسل الرد إلى بريده الإلكتروني.',
  none: 'العميل زائر ولم يترك بريداً يمكن الإرسال إليه: يُحفظ الرد هنا فقط، تواصل معه بالموبايل.',
};

function Detail({ label, children, ltr = false }) {
  return (
    <div className="adm-detail">
      <dt>{label}</dt>
      <dd>{ltr ? <span dir="ltr">{children}</span> : children}</dd>
    </div>
  );
}

function Conversation({ messages }) {
  return (
    <ol className="adm-rr-thread">
      {messages.map((message) => {
        const fromCustomer = message.author === 'customer';
        const delivery = EMAIL_DELIVERY[message.emailDelivery];
        return (
          <li key={message.id} className={`adm-rr-msg${fromCustomer ? ' is-customer' : ''}`}>
            <div className="adm-rr-msg__head">
              <Icon name={fromCustomer ? 'person' : 'support_agent'} size={18} />
              <strong>{message.authorName}</strong>
              <span className="adm-muted">{fromCustomer ? 'العميل' : 'فريق دقة'}</span>
              <time className="adm-muted adm-rr-msg__time" dateTime={message.createdAt}>
                {formatDate(message.createdAt, true)}
              </time>
            </div>
            <p className="adm-rr-msg__body">{message.body}</p>
            <MessageExtras message={message} />
            {delivery ? (
              <div className="adm-row adm-row--wrap">
                <Chip tone={delivery.tone}>{delivery.label}</Chip>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/** The reply with its optional destination (registered customers only: a guest has no inbox) and appointment. */
function ReplyForm({ message, onReply }) {
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const extras = useReplyExtras();

  const submit = async (event) => {
    event.preventDefault();
    const text = body.trim();
    // An appointment can be sent on its own.
    const missing = text.length < 2 && !(extras.hasAppointment && !text);
    setErrors(missing ? { body: 'اكتب الرد' } : {});
    if (!extras.check() || missing) return;

    setBusy(true);
    const result = await onReply({ body: text, ...extras.body() });
    setBusy(false);
    if (result.ok) {
      setBody('');
      extras.reset();
      return;
    }
    const fields = apiFieldErrors(result.error);
    extras.applyErrors(fields);
    setErrors({ body: fields.body, form: result.error?.message || 'تعذر إرسال الرد' });
  };

  return (
    <form className="adm-form" onSubmit={submit} noValidate>
      <TextInput
        multiline
        rows={4}
        label="الرد على العميل"
        placeholder={extras.hasAppointment ? 'رسالة مع الموعد (اختياري)…' : 'اكتب الرد…'}
        hint={REPLY_HINTS[message.replyChannel]}
        maxLength={CONTACT_MESSAGE_MAX}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        error={errors.body}
      />
      <ReplyExtrasFields extras={extras} requests={message.reviewRequests} registered={message.customer.registered} fallback='هذه المحادثة' />
      {errors.form ? (
        <p className="adm-field__error" role="alert">
          {errors.form}
        </p>
      ) : null}
      <div className="adm-row">
        <Button type="submit" icon="send" busy={busy}>
          إرسال الرد
        </Button>
      </div>
    </form>
  );
}

/**
 * One contact message (/admin/messages/<id>), the page admin notifications open: customer and
 * contact details, the conversation, the reply with its optional destination, and the status.
 */
export default function AdminMessageDetailPage() {
  // A new notification (message, reply, request, documents) refreshes what is on screen.
  const latest = useInbox().items[0]?.id;
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [state, setState] = useState({ status: 'loading', message: null, error: null });
  const [busyStatus, setBusyStatus] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    let active = true;
    // Another message (a notification opened from this page) replaces this one.
    setState((s) => ({ status: 'loading', message: s.message?.id === id ? s.message : null, error: null }));
    adminApi
      .contactMessage(id)
      .then(({ message }) => active && setState({ status: 'success', message, error: null }))
      .catch((error) => active && setState((s) => ({ status: 'error', message: s.message, error })));
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let cancel;
    const timer = window.setTimeout(() => {
      cancel = load();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      cancel?.();
    };
  }, [load, latest]);

  const { message } = state;
  const customer = message?.customer;

  const changeStatus = async (status) => {
    setBusyStatus(true);
    try {
      const data = await adminApi.contactStatus(id, status);
      setState({ status: 'success', message: data.message, error: null });
      toast.success('تم تغيير الحالة');
    } catch (error) {
      toast.error(error?.message || 'تعذر تغيير الحالة');
    } finally {
      setBusyStatus(false);
    }
  };

  const reply = async (body) => {
    try {
      const data = await adminApi.contactReply(id, body);
      setState({ status: 'success', message: data.message, error: null });
      const delivery = data.message.messages.at(-1)?.emailDelivery;
      if (delivery === 'failed') toast.error('حُفظ الرد لكن تعذر إرساله بالبريد الإلكتروني');
      else toast.success(delivery === 'none' ? 'تم حفظ الرد' : 'تم إرسال الرد للعميل');
      return { ok: true };
    } catch (error) {
      return { ok: false, error };
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await adminApi.deleteContactMessage(id);
      navigate(ROUTES.adminMessages, { replace: true });
    } catch (error) {
      setDeleting(false);
      setConfirming(false);
      toast.error(error?.message || 'تعذر حذف الرسالة');
    }
  };

  const missing = state.error?.status === 404 || state.error?.status === 422;

  return (
    <AdminLayout
      title={message ? `رسالة ${message.number}` : 'رسالة تواصل'}
      subtitle={message ? (message.service?.title ?? message.topicLabel) : 'تفاصيل الرسالة'}
      actions={
        <>
          <Link title="الرجوع إلى صندوق رسائل التواصل" to={ROUTES.adminMessages} className="adm-btn adm-btn--ghost">
            <Icon name="arrow_back" size={18} />
            كل الرسائل
          </Link>
          <Button variant="ghost" icon="refresh" onClick={load} busy={state.status === 'loading' && Boolean(message)}>
            تحديث
          </Button>
        </>
      }>
      {toast.element}
      {state.status === 'loading' && !message ? (
        <div className="adm-stack">
          <DetailsSkeleton rows={5} label="جارٍ تحميل الرسالة" />
          <CardsSkeleton count={2} label="جارٍ تحميل المحادثة" />
        </div>
      ) : null}
      {state.status === 'error' && missing && !message ? (
        <EmptyState
          icon="search_off"
          title="الرسالة غير موجودة"
          text="ربما تم حذفها."
          action={
            <Link title="العودة إلى قائمة رسائل التواصل" to={ROUTES.adminMessages} className="adm-btn adm-btn--secondary">
              العودة لكل الرسائل
            </Link>
          }
        />
      ) : null}
      {state.status === 'error' && !(missing && !message) ? <ErrorState error={state.error} onRetry={load} /> : null}

      {message ? (
        <div className="adm-rr-layout">
          <div className="adm-stack">
            <section className="adm-card" aria-labelledby="msg-conversation">
              <div className="adm-card__head">
                <h2 className="adm-card__title" id="msg-conversation">
                  <Icon name="forum" size={20} />
                  المحادثة
                </h2>
                <Chip tone={contactStatusTone(message.status)}>{message.statusLabel}</Chip>
              </div>
              <Conversation messages={message.messages} />
            </section>
            <section className="adm-card" aria-labelledby="msg-reply">
              <div className="adm-card__head">
                <h2 className="adm-card__title" id="msg-reply">
                  <Icon name="reply" size={20} />
                  رد جديد
                </h2>
              </div>
              <ReplyForm key={message.id} message={message} onReply={reply} />
            </section>
          </div>

          <div className="adm-stack">
            <section className="adm-card" aria-labelledby="msg-customer">
              <div className="adm-card__head">
                <h2 className="adm-card__title" id="msg-customer">
                  <Icon name="person" size={20} />
                  بيانات العميل
                </h2>
                <Chip tone={customer.registered ? 'success' : 'muted'}>{customer.registered ? 'عميل مسجل' : 'زائر'}</Chip>
              </div>
              <dl className="adm-details">
                <Detail label="الاسم">{customer.name}</Detail>
                <Detail label="رقم الموبايل">
                  <a title={`الاتصال بالعميل على ${displayPhone(customer.phone)}`} className="adm-link" href={`tel:${customer.phone}`} dir="ltr">
                    {displayPhone(customer.phone)}
                  </a>
                </Detail>
                <Detail label="البريد الإلكتروني">
                  {customer.email ? (
                    <a title={`مراسلة العميل على ${customer.email}`} className="adm-link" href={`mailto:${customer.email}`} dir="ltr">
                      {customer.email}
                    </a>
                  ) : (
                    '—'
                  )}
                </Detail>
                {customer.accountEmail && customer.accountEmail !== customer.email ? (
                  <Detail label="بريد الحساب" ltr>
                    {customer.accountEmail}
                  </Detail>
                ) : null}
              </dl>
            </section>
            <section className="adm-card" aria-labelledby="msg-info">
              <div className="adm-card__head">
                <h2 className="adm-card__title" id="msg-info">
                  <Icon name="info" size={20} />
                  بيانات الرسالة
                </h2>
              </div>
              <div className="adm-form">
                <dl className="adm-details">
                  <Detail label="رقم الرسالة" ltr>
                    {message.number}
                  </Detail>
                  <Detail label="نوع الطلب">{message.topicLabel}</Detail>
                  <Detail label="الخدمة المطلوبة">{message.service?.title ?? '—'}</Detail>
                  <Detail label="تاريخ الإرسال">{formatDate(message.createdAt, true)}</Detail>
                  <Detail label="مرسلة من">{PLATFORMS[message.platform] ?? '—'}</Detail>
                </dl>
                <SelectInput label="الحالة" value={message.status} onChange={(event) => void changeStatus(event.target.value)} disabled={busyStatus}>
                  {CONTACT_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </SelectInput>
                <div className="adm-row">
                  <Button variant="danger" icon="delete" onClick={() => setConfirming(true)}>
                    حذف الرسالة
                  </Button>
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : null}

      <Dialog
        open={confirming}
        title="حذف الرسالة؟"
        description="ستُحذف المحادثة كاملة من لوحة التحكم ومن حساب العميل، ولا يمكن التراجع عن ذلك."
        onClose={() => setConfirming(false)}
        busy={deleting}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)} disabled={deleting}>
              إلغاء
            </Button>
            <Button variant="danger" icon="delete" onClick={remove} busy={deleting}>
              حذف نهائياً
            </Button>
          </>
        }
      />
    </AdminLayout>
  );
}
