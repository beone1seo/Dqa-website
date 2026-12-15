import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';

import { documentsApi } from '../../api/documents/index.js';
import { requestsApi } from '../../api/requests/index.js';
import { fullTime } from '../../components/notifications/notificationFormat.js';
import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { TextArea } from '../../components/ui/index.js';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { priceText } from '../../components/shared/price-text.js';
import { Icon } from '../../design-system/Icon.jsx';
import { MessageBlocks } from '../../features/questionnaire/MessageBlocks.jsx';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { CONTACT_MESSAGE_MAX, replySchema } from '../../utils/contact-schemas.js';
import { openBlob } from '../../utils/files.js';
import { localPhone } from '../../utils/profile-schemas.js';
import { AccountTabs, ActionLink, Toast } from '../documents/DocumentsBits.jsx';
import { fileVisual, formatBytes, formatDate } from '../documents/documentFormat.js';
import { AttachDocuments } from './AttachDocuments.jsx';
import { AppointmentCard, StatusChip, ThreadMessage } from './RequestBits.jsx';
import { money, timelineText } from './requestFormat.js';

const TOAST_MS = 5000;

/**
 * One request of the signed-in customer (/requests/<id>), the page its notifications open: status,
 * what the team asks for, appointment, answers, conversation, quotations, documents and files.
 * ?focus=documents (a request to upload documents) goes straight to the documents.
 */
export default function RequestPage() {
  useSeoOverride({ title: 'تفاصيل الطلب', noindex: true });
  const { id } = useParams();
  return (
    <SiteLayout>
      <div className="mydocs">
        <AccountTabs
          end={
            <ActionLink to={ROUTES.requests} icon="arrow_forward" variant="outline" title="الرجوع إلى قائمة طلباتك">
              كل الطلبات
            </ActionLink>
          }
        />
        <Request key={id} id={id} />
      </div>
    </SiteLayout>
  );
}

function Request({ id }) {
  const [state, setState] = useState({ status: 'loading', detail: null, error: null });
  const [toast, setToast] = useState(null);
  const latest = useInbox().items[0]?.id;

  const load = useCallback(
    () =>
      requestsApi
        .request(id)
        .then((detail) => setState({ status: 'ready', detail, error: null }))
        // A failed refresh keeps the request already on screen.
        .catch((error) => setState((s) => (s.detail ? s : { status: 'error', detail: null, error }))),
    [id],
  );

  // First load, then again when a notification arrives or the tab comes back.
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load, latest]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (state.status === 'loading') return <RequestSkeleton />;
  if (state.status === 'error') return <RequestError error={state.error} onRetry={() => void load()} />;

  /** Every action answers the whole updated request. */
  const update = (detail, text) => {
    setState({ status: 'ready', detail, error: null });
    setToast({ text, tone: 'success' });
  };
  const fail = (error, fallback) => setToast({ text: error?.message || fallback, tone: 'error' });

  return (
    <>
      <RequestDetail detail={state.detail} onUpdate={update} onError={fail} />
      <Toast toast={toast} />
    </>
  );
}

function Card({ icon, title, id, children, focusRef }) {
  return (
    <section ref={focusRef} tabIndex={focusRef ? -1 : undefined} className="mydocs-card req-card" aria-labelledby={id}>
      <h2 id={id} className="req-card__title">
        <Icon name={icon} size={22} />
        {title}
      </h2>
      {children}
    </section>
  );
}

function RequestDetail({ detail, onUpdate, onError }) {
  const { request, answers, documents, messages, offers, files, timeline } = detail;
  const { actions } = request;
  const [params] = useSearchParams();
  const location = useLocation();
  const documentsRef = useRef(null);
  const focusDocuments = params.get('focus') === 'documents';
  const asked = request.status === 'info_required' ? [...messages].reverse().find((message) => message.kind === 'info_request') : null;

  useEffect(() => {
    if (!focusDocuments) return undefined;
    const timer = window.setTimeout(() => {
      documentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      documentsRef.current?.focus({ preventScroll: true });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [focusDocuments, location.key]);

  const open = (item, fetchBlob, disposition) => openBlob(fetchBlob, item, disposition).catch((error) => onError(error, 'تعذر فتح الملف'));

  return (
    <div className="req-layout">
      <div className="req-main">
        <section className="mydocs-card req-card" aria-labelledby="req-title">
          <div className="req-head">
            <div>
              <p className="req-head__source">{request.sourceLabel}</p>
              <h1 id="req-title" className="mydocs-title">
                {request.service?.title ?? 'طلب مراجعة مستندات'}
              </h1>
              <p className="mydocs-muted">
                طلب رقم <bdi dir="ltr">{request.number}</bdi> — {formatDate(request.submittedAt)}
              </p>
            </div>
            <StatusChip status={request.status} label={request.statusLabel} />
          </div>
          {request.description ? <p className="req-text">{request.description}</p> : null}
        </section>

        {asked ? (
          <section className="mydocs-card req-card req-asked" aria-labelledby="req-asked">
            <h2 id="req-asked" className="req-card__title">
              <Icon name="notification_important" size={22} />
              مطلوب منك
            </h2>
            <p className="req-text">{asked.body}</p>
            <p className="mydocs-muted">أرفق المستندات من قسم «مستندات الطلب» أو اكتب ردك لفريق دقة.</p>
          </section>
        ) : null}

        <AppointmentCard appointment={request.appointment} />

        {offers.length ? (
          <Card icon="request_quote" title="عروض الأسعار" id="req-offers">
            {offers.map((offer) => (
              <Offer key={offer.id} requestId={request.id} offer={offer} canDecide={actions.canDecideOffer && offer.status === 'sent' && !offer.expired} onUpdate={onUpdate} onError={onError} onOpen={open} />
            ))}
          </Card>
        ) : null}

        <Card icon="forum" title="المحادثة مع فريق دقة" id="req-messages">
          {messages.length ? (
            <ol className="msg-thread__list" aria-live="polite">
              {messages.map((message) => (
                <ThreadMessage key={message.id} message={message}>
                  {message.documentIds.length ? (
                    <p className="msg-bubble__note">
                      <Icon name="attach_file" size={18} />
                      {documents
                        .filter((doc) => message.documentIds.includes(doc.id))
                        .map((doc) => doc.name)
                        .join('، ') || 'مستندات مرفقة'}
                    </p>
                  ) : null}
                </ThreadMessage>
              ))}
            </ol>
          ) : (
            <p className="mydocs-muted">ردود فريق دقة وتحديثاته هتظهر هنا وفي إشعاراتك.</p>
          )}
          {actions.canReply ? <ReplyForm id={request.id} onSent={(next) => onUpdate(next, 'تم إرسال ردك إلى فريق دقة')} /> : <p className="mydocs-muted">تم إغلاق هذا الطلب.</p>}
        </Card>

        <Card icon="folder_open" title="مستندات الطلب" id="req-documents" focusRef={documentsRef}>
          {documents.length ? (
            <ul className="req-files">
              {documents.map((doc) => (
                <FileRow key={doc.id} item={doc} note={doc.requestNote} onOpen={(disposition) => void open(doc, () => documentsApi.file(doc.id, disposition), disposition)} />
              ))}
            </ul>
          ) : (
            <p className="mydocs-muted">لا توجد مستندات مرفقة بهذا الطلب.</p>
          )}
          {actions.canAddDocuments ? <AttachDocuments requestId={request.id} attached={documents} startOpen={focusDocuments} onAdded={(next) => onUpdate(next, 'تمت إضافة المستندات إلى الطلب')} /> : null}
        </Card>

        {files.length ? (
          <Card icon="task" title="ملفات من فريق دقة" id="req-files">
            <ul className="req-files">
              {files.map((file) => (
                <FileRow key={file.id} item={file} label={file.kindLabel} note={file.description} onOpen={(disposition) => void open(file, () => requestsApi.file(request.id, file.id, disposition), disposition)} />
              ))}
            </ul>
          </Card>
        ) : null}

        {answers.length ? (
          <Card icon="checklist" title="إجاباتك على أسئلة الخدمة" id="req-answers">
            <ol className="req-answers">
              {answers.map((item, index) => (
                <li key={index}>
                  <p className="req-answers__question">{item.question}</p>
                  <p className="req-answers__answer">
                    <Icon name="check_circle" size={18} />
                    {item.answer}
                  </p>
                  {item.price ? (
                    <p className="req-answers__price">
                      <Icon name="sell" size={16} />
                      <span>
                        سعر الاختيار عند الطلب: <strong>{priceText(item.price)}</strong>
                        {item.price.label ? <span className="req-answers__price-label">{item.price.label}</span> : null}
                      </span>
                    </p>
                  ) : null}
                  {item.blocks.length ? (
                    <details className="req-answers__more">
                      <summary>تفاصيل هذه الإجابة</summary>
                      <MessageBlocks blocks={item.blocks} />
                    </details>
                  ) : null}
                </li>
              ))}
            </ol>
          </Card>
        ) : null}
      </div>

      <aside className="req-side">
        <Card icon="timeline" title="متابعة الطلب" id="req-timeline">
          <ol className="req-timeline">
            {[...timeline].reverse().map((event) => (
              <li key={event.id}>
                <span>{timelineText(event)}</span>
                <time dateTime={event.at}>{fullTime(event.at)}</time>
              </li>
            ))}
          </ol>
        </Card>
        <Card icon="contact_phone" title="بيانات التواصل" id="req-contact">
          <dl className="req-details">
            <Detail label="طريقة التواصل">{request.contactPreference.label}</Detail>
            <Detail label="الاسم">{request.profile.fullName}</Detail>
            <Detail label="الموبايل">
              <bdi dir="ltr">{localPhone(request.profile.phone)}</bdi>
            </Detail>
            <Detail label="الصفة">{request.profile.companyRole?.label}</Detail>
            <Detail label="المحافظة">{request.profile.governorate}</Detail>
            <Detail label="الشركة">{request.profile.companyName}</Detail>
          </dl>
        </Card>
      </aside>
    </div>
  );
}

const Detail = ({ label, children }) =>
  children ? (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  ) : null;

function FileRow({ item, label, note, onOpen }) {
  const visual = fileVisual(item);
  return (
    <li className="req-file">
      <span className={`mydocs-doc__icon mydocs-doc__icon--${visual.tone}`} aria-hidden="true">
        <Icon name={visual.icon} size={22} />
      </span>
      <div className="req-file__copy">
        <strong>{item.name}</strong>
        <span className="mydocs-muted">
          {label ? `${label} · ` : ''}
          <bdi dir="ltr">{`${item.fileType} • ${formatBytes(item.size)}`}</bdi>
        </span>
        {note ? <span className="mydocs-muted">{note}</span> : null}
      </div>
      <button type="button" className="mydocs-icon-btn" aria-label={`عرض ${item.name}`} title="عرض" onClick={() => onOpen('inline')}>
        <Icon name="visibility" size={18} />
      </button>
      <button type="button" className="mydocs-icon-btn" aria-label={`تحميل ${item.name}`} title="تحميل" onClick={() => onOpen('attachment')}>
        <Icon name="download" size={18} />
      </button>
    </li>
  );
}

function Offer({ requestId, offer, canDecide, onUpdate, onError, onOpen }) {
  const [confirming, setConfirming] = useState(null); // 'accept' | 'reject'
  const [busy, setBusy] = useState(false);
  const { governmentFees: fees } = offer;

  const decide = async () => {
    setBusy(true);
    try {
      if (confirming === 'accept') onUpdate(await requestsApi.acceptOffer(requestId, offer.id), 'تم قبول عرض السعر، وسيتواصل معك فريق دقة');
      else onUpdate(await requestsApi.rejectOffer(requestId, offer.id), 'تم تسجيل رفضك لعرض السعر');
      setConfirming(null);
    } catch (error) {
      onError(error, 'تعذر تسجيل ردك على العرض');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="req-offer">
      <div className="req-head">
        <strong className="req-offer__amount">{money(offer.amount)}</strong>
        <span className="mydocs-tag">{offer.statusLabel}</span>
      </div>
      <p className="req-text">{offer.scope}</p>
      {offer.includedServices.length ? (
        <ul className="req-offer__items">
          {offer.includedServices.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      ) : null}
      <p className="mydocs-muted">
        {fees.included ? 'الرسوم الحكومية مشمولة في العرض.' : `الرسوم الحكومية غير مشمولة${fees.amount ? ` (${money(fees.amount)})` : ''}.`}
        {fees.note ? ` ${fees.note}` : ''}
      </p>
      {offer.terms ? <p className="req-text">{offer.terms}</p> : null}
      {offer.expiresAt ? <p className="mydocs-muted">{`العرض ساري حتى ${formatDate(offer.expiresAt)}`}</p> : null}
      {offer.file ? (
        <button type="button" className="mydocs-link" onClick={() => void onOpen(offer.file, () => requestsApi.file(requestId, offer.file.id, 'inline'), 'inline')}>
          عرض ملف العرض
        </button>
      ) : null}
      {canDecide && confirming ? (
        <div className="req-offer__actions" role="group" aria-label="تأكيد القرار">
          <p className="req-text">{confirming === 'accept' ? 'تأكيد الموافقة على عرض السعر؟' : 'تأكيد رفض عرض السعر؟'}</p>
          <button type="button" className={`mydocs-btn mydocs-btn--${confirming === 'accept' ? 'primary' : 'danger'}`} onClick={() => void decide()} disabled={busy} aria-busy={busy || undefined}>
            {confirming === 'accept' ? 'نعم، موافق' : 'نعم، رفض'}
          </button>
          <button type="button" className="mydocs-btn mydocs-btn--outline" onClick={() => setConfirming(null)} disabled={busy}>
            رجوع
          </button>
        </div>
      ) : null}
      {canDecide && !confirming ? (
        <div className="req-offer__actions">
          <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={() => setConfirming('accept')}>
            الموافقة على العرض
          </button>
          <button type="button" className="mydocs-btn mydocs-btn--outline" onClick={() => setConfirming('reject')}>
            رفض العرض
          </button>
        </div>
      ) : null}
    </article>
  );
}

function ReplyForm({ id, onSent }) {
  const { form, field, submit, submitting, formError } = useAuthForm({
    schema: replySchema,
    defaultValues: { body: '' },
    apiFields: ['body'],
    onValid: async ({ body }) => {
      const detail = await requestsApi.reply(id, { body: body.trim() });
      form.reset({ body: '' });
      onSent(detail);
    },
  });
  return (
    <form className="msg-reply" onSubmit={submit} noValidate>
      <TextArea label="اكتب ردك" placeholder="اكتب رسالتك لفريق دقة..." rows={3} maxLength={CONTACT_MESSAGE_MAX} {...field('body')} />
      <FormAlert message={formError} />
      <button type="submit" className="mydocs-btn mydocs-btn--primary mydocs-btn--lg" disabled={submitting} aria-busy={submitting || undefined}>
        {submitting ? <span className="dqa-spinner" aria-hidden="true" /> : <Icon name="send" size={20} />}
        <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال الرد'}</span>
      </button>
    </form>
  );
}

function RequestSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل الطلب" className="mydocs-card req-card">
      <SkeletonText lineHeight={32} width="50%" />
      <SkeletonText lineHeight={22} width="30%" />
      <SkeletonText lineHeight={22} lines={4} lastWidth="60%" />
    </SkeletonGroup>
  );
}

function RequestError({ error, onRetry }) {
  const missing = error?.status === 404 || error?.status === 422;
  return (
    <section className="mydocs-card mydocs-state" role="alert">
      <Icon name={missing ? 'search_off' : 'cloud_off'} size={40} className="mydocs-state__icon" />
      <h1 className="mydocs-state__title">{missing ? 'الطلب غير موجود' : 'تعذر تحميل الطلب'}</h1>
      <p className="mydocs-muted">{missing ? 'ربما يخص حساباً آخر أو أن الرابط غير صحيح.' : error?.message}</p>
      {missing ? (
        <ActionLink to={ROUTES.requests} title="عرض كل طلباتك لدى مكتب دقة">كل طلباتي</ActionLink>
      ) : (
        <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={onRetry}>
          إعادة المحاولة
        </button>
      )}
    </section>
  );
}
