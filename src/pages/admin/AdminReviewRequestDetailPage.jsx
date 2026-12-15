import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { adminApi } from '../../api/admin/index.js';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { priceText } from '../../components/shared/price-text.js';
import { Icon } from '../../design-system/Icon.jsx';
import { AdminLayout } from '../../layouts/AdminLayout.jsx';
import { MessageBlocks } from '../../features/questionnaire/MessageBlocks.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { openBlob } from '../../utils/files.js';
import { Button, CardsSkeleton, Chip, DetailsSkeleton, EmptyState, ErrorState } from './components/AdminUi.jsx';
import { formatDate } from './components/admin-format.js';
import { useToast } from './components/use-toast.jsx';
import { AssignForm, DqaFilesList, FileEditDialog, FileUploadDialog, MessageForm, MessageList, OfferCard, OfferDialog, StatusDialog, Timeline } from './components/ReviewRequestParts.jsx';
import { DOCUMENT_STAGE_LABELS, TRANSACTION_VOLUME_LABELS, displayPhone, formatBytes, n, statusTone, waitingFor } from './reviewRequestLabels.js';

function Detail({ label, children, ltr = false }) {
  return (
    <div className="adm-detail">
      <dt>{label}</dt>
      <dd>{ltr ? <span dir="ltr">{children}</span> : children}</dd>
    </div>
  );
}

const or = (value) => (value === null || value === undefined || value === '' ? '—' : value);

function Section({ icon, title, actions, children, className = '', id }) {
  return (
    <section className={`adm-card ${className}`} aria-labelledby={id}>
      <div className="adm-card__head">
        <h2 className="adm-card__title" id={id}>
          <Icon name={icon} size={20} />
          {title}
        </h2>
        {actions ? <div className="adm-row adm-row--wrap">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

/**
 * One review request: header, customer, documents, DQA files, status actions, conversation,
 * internal notes, quotations, reviewer and audit trail. Every action returns the whole updated
 * request, which replaces the page state. 409 conflicts (someone else changed the request) show
 * the server's message with a refresh button.
 */
export default function AdminReviewRequestDetailPage() {
  // A new notification (message, reply, request, documents) refreshes what is on screen.
  const latest = useInbox().items[0]?.id;
  const { id } = useParams();
  const toast = useToast();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [reviewers, setReviewers] = useState([]);
  const [conflict, setConflict] = useState(null);
  const [transition, setTransition] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [editingFile, setEditingFile] = useState(null);
  const [offering, setOffering] = useState(false);
  const [busyKey, setBusyKey] = useState(null);

  const load = useCallback(() => {
    let active = true;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    adminApi
      .reviewRequest(id)
      .then((data) => {
        if (!active) return;
        setState({ status: 'success', data, error: null });
        setConflict(null);
      })
      .catch((error) => active && setState((s) => ({ status: 'error', data: s.data, error })));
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

  useEffect(() => {
    let active = true;
    adminApi
      .reviewReviewers()
      .then(({ items }) => active && setReviewers(items))
      .catch(() => active && setReviewers([]));
    return () => {
      active = false;
    };
  }, []);

  /** Runs an action that returns the updated request; never throws. */
  const run = async (action, success) => {
    try {
      const detail = await action();
      setState({ status: 'success', data: detail, error: null });
      setConflict(null);
      if (success) toast.success(success);
      return { ok: true };
    } catch (error) {
      if (error?.status === 409) setConflict(error.message || 'تم تغيير الطلب من مكان آخر. حدّث الصفحة ثم أعد المحاولة.');
      if (!error?.fieldErrors || !Object.keys(error.fieldErrors).length) toast.error(error?.message || 'تعذر حفظ التغيير');
      return { ok: false, error };
    }
  };

  const openFile = async (key, fetchBlob, item, disposition) => {
    setBusyKey(`${key}:${disposition}`);
    try {
      await openBlob(fetchBlob, item, disposition);
    } catch (error) {
      toast.error(error?.message || 'تعذر فتح الملف');
    } finally {
      setBusyKey(null);
    }
  };
  const openDocument = (doc, disposition) => openFile(doc.id, () => adminApi.documentFile(doc.id, disposition), doc, disposition);
  const openDqaFile = (file, disposition) => openFile(file.id, () => adminApi.reviewFile(id, file.id, disposition), file, disposition);

  const toggleVisibility = async (file, customerVisible) => {
    setBusyKey(`${file.id}:visible`);
    await run(() => adminApi.reviewUpdateFile(id, file.id, { customerVisible }), customerVisible ? 'أصبح الملف متاحاً للعميل' : 'تم إخفاء الملف عن العميل');
    setBusyKey(null);
  };

  const data = state.data;
  const request = data?.request;
  const customer = data?.customer;
  const profile = request?.profile;
  const lastOffer = data?.offers?.[0] ?? null;

  return (
    <AdminLayout
      title={request ? `طلب ${request.number}` : 'طلب عميل'}
      subtitle={request ? request.statusLabel : 'تفاصيل الطلب'}
      actions={
        <>
          <Link title="الرجوع إلى قائمة طلبات العملاء" to={ROUTES.adminReviewRequests} className="adm-btn adm-btn--ghost">
            <Icon name="arrow_back" size={18} />
            كل الطلبات
          </Link>
          <Button variant="ghost" icon="refresh" onClick={load} busy={state.status === 'loading' && Boolean(data)}>
            تحديث
          </Button>
        </>
      }>
      {toast.element}
      {state.status === 'loading' && !data ? (
        <div className="adm-stack">
          <DetailsSkeleton rows={6} label="جارٍ تحميل الطلب" />
          <CardsSkeleton count={3} label="جارٍ تحميل تفاصيل الطلب" />
        </div>
      ) : null}
      {state.status === 'error' && !data ? (
        state.error?.status === 404 ? (
          <EmptyState
            icon="search_off"
            title="الطلب غير موجود"
            text={state.error.message}
            action={
              <Link title="العودة إلى كل طلبات العملاء" to={ROUTES.adminReviewRequests} className="adm-btn adm-btn--secondary">
                العودة لكل الطلبات
              </Link>
            }
          />
        ) : (
          <ErrorState error={state.error} onRetry={load} />
        )
      ) : null}

      {request ? (
        <div className={`adm-stack${state.status === 'loading' ? ' adm-rr-refreshing' : ''}`}>
          {conflict ? (
            <div className="adm-card adm-card--warn adm-rr-conflict" role="alert">
              <Icon name="sync_problem" size={22} />
              <p>{conflict}</p>
              <Button variant="secondary" icon="refresh" onClick={load} busy={state.status === 'loading'}>
                تحديث الطلب
              </Button>
            </div>
          ) : null}
          {state.status === 'error' ? <ErrorState error={state.error} onRetry={load} /> : null}

          {/* Header */}
          <section className="adm-card adm-rr-header" aria-label="بيانات الطلب">
            <div className="adm-row adm-row--wrap adm-rr-header__top">
              <strong className="adm-rr-number" dir="ltr">
                {request.number}
              </strong>
              <Chip tone="neutral">{request.sourceLabel}</Chip>
              <Chip tone={statusTone(request.status)}>{request.statusLabel}</Chip>
              {request.awaitingCustomer ? (
                <Chip tone="orange" icon="hourglass_top">
                  بانتظار العميل
                </Chip>
              ) : null}
              {request.assignedAdmin ? (
                <Chip tone="navy" icon="person">
                  {request.assignedAdmin.name || 'مراجع'}
                </Chip>
              ) : (
                <Chip tone="muted">غير مسند</Chip>
              )}
            </div>
            <dl className="adm-details adm-details--3">
              <Detail label="الخدمة">{request.service?.title ?? 'مراجعة عامة (بدون خدمة محددة)'}</Detail>
              <Detail label="طريقة التواصل المفضلة">{request.contactPreference?.label ?? '—'}</Detail>
              <Detail label="تاريخ التقديم">{formatDate(request.submittedAt, true)}</Detail>
              <Detail label="في الحالة الحالية منذ">
                {waitingFor(request.statusChangedAt)} <span className="adm-muted">({formatDate(request.statusChangedAt, true)})</span>
              </Detail>
              <Detail label="آخر تحديث">{formatDate(request.updatedAt, true)}</Detail>
              <Detail label="آخر نشاط للعميل">{formatDate(request.lastCustomerActivityAt, true)}</Detail>
              <Detail label="آخر نشاط لدقة">{formatDate(request.lastAdminActivityAt, true)}</Detail>
              {request.noticeReceivedAt ? <Detail label="تاريخ استلام الإخطار">{formatDate(request.noticeReceivedAt)}</Detail> : null}
              {request.appointment ? <Detail label="الموعد">{`${request.appointment.dateLabel} - ${request.appointment.timeLabel}`}</Detail> : null}
              {request.completedAt ? <Detail label="تاريخ الانتهاء">{formatDate(request.completedAt, true)}</Detail> : null}
            </dl>
            {request.description ? (
              <div className="adm-rr-description">
                <p className="adm-field__label">وصف العميل للطلب</p>
                <p className="adm-rr-pre">{request.description}</p>
              </div>
            ) : null}
          </section>

          <div className="adm-rr-layout">
            <div className="adm-stack">
              {/* Customer */}
              <Section icon="person" title="بيانات العميل" id="rr-customer">
                <div className="adm-stack adm-stack--sm">
                  <p className="adm-field__label">الحساب</p>
                  {customer ? (
                    <dl className="adm-details">
                      <Detail label="الاسم">
                        {customer.name}
                        {!customer.isEmailVerified ? (
                          <>
                            {' '}
                            <Chip tone="orange">بانتظار تأكيد البريد</Chip>
                          </>
                        ) : null}
                      </Detail>
                      <Detail label="البريد الإلكتروني" ltr>
                        {customer.email}
                      </Detail>
                      <Detail label="رقم الموبايل" ltr>
                        {displayPhone(customer.phone) || '—'}
                      </Detail>
                      <Detail label="حجم التعاملات السنوية">{TRANSACTION_VOLUME_LABELS[customer.annualTransactionVolume] ?? 'لم يحدد'}</Detail>
                      <Detail label="تاريخ التسجيل">{formatDate(customer.createdAt)}</Detail>
                    </dl>
                  ) : (
                    <p className="adm-muted">الحساب غير متاح (ربما حُذف).</p>
                  )}
                  <p className="adm-field__label">البيانات المرسلة مع الطلب</p>
                  <dl className="adm-details">
                    <Detail label="الاسم بالكامل">{or(profile?.fullName)}</Detail>
                    <Detail label="الصفة في الشركة">{or(profile?.companyRole?.label)}</Detail>
                    <Detail label="رقم الموبايل" ltr>
                      {displayPhone(profile?.phone) || '—'}
                    </Detail>
                    <Detail label="المحافظة">{or(profile?.governorate)}</Detail>
                    <Detail label="المنطقة">{or(profile?.area)}</Detail>
                    <Detail label="اسم الشركة">{or(profile?.companyName)}</Detail>
                    <Detail label="النشاط التجاري">{or(profile?.businessActivity)}</Detail>
                    <Detail label="المأمورية الضريبية">{or(profile?.taxOffice)}</Detail>
                    <Detail label="الكيان القانوني">{or(profile?.legalEntity?.label)}</Detail>
                    <Detail label="حجم التعاملات">{or(TRANSACTION_VOLUME_LABELS[profile?.transactionVolume] ?? profile?.transactionVolume)}</Detail>
                    <Detail label="الوضع المحاسبي">{or(profile?.accountingStatus?.label)}</Detail>
                  </dl>
                </div>
              </Section>

              {/* Answers of the service's questions */}
              {data.answers.length ? (
                <Section icon="checklist" title={`إجابات العميل (${n(data.answers.length)})`} id="rr-answers">
                  <ol className="req-answers">
                    {data.answers.map((item, index) => (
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
                            <summary>الرسالة التي ظهرت للعميل</summary>
                            <MessageBlocks blocks={item.blocks} />
                          </details>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </Section>
              ) : null}

              {/* Customer documents */}
              <Section icon="folder_shared" title={`مستندات العميل (${n(data.documents.length)})`} id="rr-documents">
                {data.documents.length === 0 ? (
                  <EmptyState icon="folder_open" title="لا توجد مستندات متاحة" text="لطلب مستندات من العميل غيّر الحالة إلى «مطلوب استكمال» أو أرسل رسالة بوجهة رفع المستندات." />
                ) : (
                  <ul className="adm-rr-files">
                    {data.documents.map((doc) => (
                      <li key={doc.id} className="adm-rr-file">
                        <span className="adm-rr-file__icon" aria-hidden="true">
                          <Icon name={doc.extension === 'pdf' ? 'picture_as_pdf' : 'image'} size={22} />
                        </span>
                        <div className="adm-rr-file__copy">
                          <div className="adm-row adm-row--wrap">
                            <strong>{doc.name}</strong>
                            {doc.docTypeLabel ? <Chip tone="navy">{doc.docTypeLabel}</Chip> : null}
                            <Chip tone={doc.stage === 'additional' ? 'orange' : 'neutral'}>{DOCUMENT_STAGE_LABELS[doc.stage] ?? doc.stage}</Chip>
                          </div>
                          {doc.requestNote ? <p className="adm-rr-pre">ملاحظة العميل: {doc.requestNote}</p> : null}
                          <p className="adm-muted">
                            {doc.categoryLabel} •{' '}
                            <span dir="ltr">
                              {doc.fileType} • {formatBytes(doc.size)}
                            </span>{' '}
                            • أُضيف {formatDate(doc.addedAt, true)}
                          </p>
                        </div>
                        <div className="adm-rr-file__actions">
                          <div className="adm-row">
                            <Button variant="ghost" icon="visibility" busy={busyKey === `${doc.id}:inline`} onClick={() => void openDocument(doc, 'inline')}>
                              معاينة
                            </Button>
                            <Button variant="ghost" icon="download" busy={busyKey === `${doc.id}:attachment`} onClick={() => void openDocument(doc, 'attachment')}>
                              تحميل
                            </Button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              {/* DQA files */}
              <Section
                icon="cloud_upload"
                title={`ملفات دقة (${n(data.files.length)})`}
                id="rr-files"
                actions={
                  <Button icon="upload" onClick={() => setUploading(true)}>
                    رفع ملف
                  </Button>
                }>
                <DqaFilesList files={data.files} busyKey={busyKey} onToggle={(file, checked) => void toggleVisibility(file, checked)} onEdit={setEditingFile} onOpen={(file, disposition) => void openDqaFile(file, disposition)} />
              </Section>

              {/* Conversation */}
              <Section icon="forum" title="المحادثة مع العميل" id="rr-conversation">
                <div className="adm-stack">
                  <MessageList messages={data.messages} documents={data.documents} emptyTitle="لا توجد رسائل بعد" emptyText="الرسائل هنا يراها العميل في «طلباتي» على الموقع والتطبيق." />
                  {request.status === 'completed' ? (
                    <p className="adm-muted">الطلب منتهٍ: لا يستطيع العميل الرد، لكن يمكنك إرسال رسالة إليه.</p>
                  ) : null}
                  <MessageForm
                    label="رسالة للعميل"
                    placeholder="اكتب رسالتك للعميل…"
                    hint="يراها العميل ويصله إشعار. لطلب مستندات أو بيانات استخدم تغيير الحالة إلى &quot;مطلوب استكمال&quot;."
                    requests={data.customerRequests}
                    submitLabel="إرسال للعميل"
                    onSubmit={(body) => run(() => adminApi.reviewMessage(id, body), 'تم إرسال الرسالة للعميل')}
                  />
                </div>
              </Section>

              {/* Quotations */}
              <Section
                icon="request_quote"
                title="عروض الأسعار"
                id="rr-offers"
                actions={
                  <Button icon="send" onClick={() => setOffering(true)} disabled={!data.canSendOffer}>
                    {lastOffer ? 'إرسال عرض جديد' : 'إرسال عرض سعر'}
                  </Button>
                }>
                <div className="adm-stack">
                  {!data.canSendOffer ? (
                    <p className="adm-muted">
                      {request.status === 'completed'
                        ? 'الطلب منتهٍ: لا يمكن إرسال عروض أسعار.'
                        : 'ابدأ مراجعة الطلب أولاً (الحالة "قيد المراجعة" أو "تمت المراجعة") لتتمكن من إرسال عرض سعر.'}
                    </p>
                  ) : null}
                  {data.offers.length === 0 ? (
                    <EmptyState icon="request_quote" title="لم يُرسل عرض سعر بعد" />
                  ) : (
                    data.offers.map((offer) => <OfferCard key={offer.id} offer={offer} busyKey={busyKey} onOpenFile={(file, disposition) => void openDqaFile(file, disposition)} />)
                  )}
                </div>
              </Section>
            </div>

            <div className="adm-stack">
              {/* Status */}
              <Section icon="swap_horiz" title="حالة الطلب" id="rr-status">
                <div className="adm-stack adm-stack--sm">
                  <div>
                    <Chip tone={statusTone(request.status)}>{request.statusLabel}</Chip>
                  </div>
                  {data.allowedTransitions.length ? (
                    <>
                      <p className="adm-muted">الإجراءات المتاحة الآن:</p>
                      <div className="adm-rr-actions">
                        {data.allowedTransitions.map((option) => (
                          <Button key={option.value} variant={option.value === 'info_required' ? 'secondary' : 'primary'} icon="arrow_forward" onClick={() => setTransition(option)}>
                            {option.label}
                          </Button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="adm-muted">
                      {request.status === 'offer_sent'
                        ? 'بانتظار قرار العميل على عرض السعر. يمكنك إرسال إصدار جديد من العرض.'
                        : request.status === 'rejected'
                          ? 'رفض العميل العرض. يمكنك إرسال عرض سعر جديد.'
                          : request.status === 'completed'
                            ? 'الطلب منتهٍ.'
                            : 'لا توجد تغييرات حالة متاحة الآن.'}
                    </p>
                  )}
                </div>
              </Section>

              {/* Reviewer */}
              <Section icon="assignment_ind" title="المراجع المسؤول" id="rr-assign">
                <AssignForm
                  reviewers={reviewers}
                  current={request.assignedAdmin}
                  onAssign={(adminId) => run(() => adminApi.reviewAssign(id, adminId), adminId ? 'تم إسناد الطلب' : 'تم إلغاء الإسناد')}
                />
              </Section>

              {/* Internal notes */}
              <Section icon="lock" title="ملاحظات داخلية" id="rr-notes" className="adm-rr-internal">
                <div className="adm-stack">
                  <p className="adm-rr-internal__badge">
                    <Icon name="visibility_off" size={18} />
                    داخلي — لا يظهر للعميل
                  </p>
                  <MessageList messages={data.internalNotes} internal emptyTitle="لا توجد ملاحظات داخلية" />
                  <MessageForm label="ملاحظة داخلية" placeholder="ملاحظة لفريق دقة فقط…" icon="note_add" submitLabel="إضافة ملاحظة" onSubmit={(body) => run(() => adminApi.reviewNote(id, body), 'تمت إضافة الملاحظة')} />
                </div>
              </Section>

              {/* Audit trail */}
              <Section icon="history" title="سجل الطلب" id="rr-timeline">
                <Timeline events={data.events} />
              </Section>
            </div>
          </div>
        </div>
      ) : null}

      {/* Remounted per opening so every form starts clean. */}
      <StatusDialog
        key={transition?.value ?? 'none'}
        transition={transition}
        currentStatus={request?.status}
        requests={data?.customerRequests ?? []}
        onClose={() => setTransition(null)}
        onSubmit={(body) => run(() => adminApi.reviewChangeStatus(id, body), `تم تغيير الحالة إلى "${transition?.label}"`)}
      />
      {uploading ? (
        <FileUploadDialog
          open
          onClose={() => setUploading(false)}
          onUpload={(fields, onProgress) => run(() => adminApi.reviewUploadFile(id, fields, onProgress), fields.customerVisible ? 'تم رفع الملف وإتاحته للعميل' : 'تم رفع الملف')}
        />
      ) : null}
      {editingFile ? <FileEditDialog key={editingFile.id} file={editingFile} onClose={() => setEditingFile(null)} onSave={(file, patch) => run(() => adminApi.reviewUpdateFile(id, file.id, patch), 'تم حفظ بيانات الملف')} /> : null}
      {offering && data ? (
        <OfferDialog open files={data.files} lastOffer={lastOffer} onClose={() => setOffering(false)} onSend={(body) => run(() => adminApi.reviewSendOffer(id, body), 'تم إرسال عرض السعر للعميل')} />
      ) : null}
    </AdminLayout>
  );
}
