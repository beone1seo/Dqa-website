import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { contactApi } from '../../api/contact/index.js';
import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { TextArea } from '../../components/ui/index.js';
import { useInbox } from '../../context/inbox/inbox-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useSeoOverride } from '../../features/seo/use-seo-override.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { ROUTES } from '../../routes/routeConfig.js';
import { CONTACT_MESSAGE_MAX, replySchema } from '../../utils/contact-schemas.js';
import { AccountTabs, ActionLink } from '../documents/DocumentsBits.jsx';
import { ThreadMessage } from '../requests/RequestBits.jsx';

function ReplyForm({ id, onSent }) {
  const { form, field, submit, submitting, formError } = useAuthForm({
    schema: replySchema,
    defaultValues: { body: '' },
    apiFields: ['body'],
    onValid: async ({ body }) => {
      const { message } = await contactApi.reply(id, body.trim());
      form.reset({ body: '' });
      onSent(message);
    },
  });
  return (
    <form className="mydocs-card msg-reply" onSubmit={submit} noValidate>
      <TextArea label="اكتب ردك" placeholder="اكتب رسالتك لفريق دقة..." rows={3} maxLength={CONTACT_MESSAGE_MAX} {...field('body')} />
      <FormAlert message={formError} />
      <button type="submit" className="mydocs-btn mydocs-btn--primary mydocs-btn--lg" disabled={submitting} aria-busy={submitting || undefined}>
        {submitting ? <span className="dqa-spinner" aria-hidden="true" /> : <Icon name="send" size={20} />}
        <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال الرد'}</span>
      </button>
    </form>
  );
}

function Conversation({ id }) {
  const [state, setState] = useState({ status: 'loading', message: null, error: null });
  const latest = useInbox().items[0]?.id;

  const load = useCallback(
    () =>
      contactApi
        .message(id)
        .then(({ message }) => setState({ status: 'success', message, error: null }))
        // A failed refresh keeps the conversation already on screen.
        .catch((error) => setState((s) => (s.message ? s : { status: 'error', message: null, error }))),
    [id],
  );

  // First load, then again when a notification arrives or the tab comes back (a reply may have arrived).
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load, latest]);

  const { status, message, error } = state;
  if (status === 'loading') {
    return (
      <SkeletonGroup label="جارٍ تحميل المحادثة" className="mydocs-card msg-thread">
        <SkeletonText lineHeight={28} width="45%" />
        <SkeletonText lineHeight={22} lines={3} />
        <SkeletonText lineHeight={22} lines={2} />
      </SkeletonGroup>
    );
  }
  if (status === 'error') {
    const missing = error?.status === 404 || error?.status === 422;
    return (
      <section className="mydocs-card mydocs-state" role="alert">
        <Icon name={missing ? 'search_off' : 'cloud_off'} size={40} className="mydocs-state__icon" />
        <h1 className="mydocs-state__title">{missing ? 'الرسالة غير موجودة' : 'تعذر تحميل المحادثة'}</h1>
        <p className="mydocs-muted">{missing ? 'ربما تم حذفها أو أنها تخص حساباً آخر.' : error?.message}</p>
        {missing ? null : (
          <button type="button" className="mydocs-btn mydocs-btn--primary" onClick={() => void load()}>
            إعادة المحاولة
          </button>
        )}
      </section>
    );
  }
  return (
    <>
      <section className="mydocs-card msg-thread" aria-labelledby="msg-title">
        <div className="msg-thread__head">
          <div>
            <h1 id="msg-title" className="msg-thread__title">
              {message.service?.title ?? message.topicLabel}
            </h1>
            <p className="mydocs-muted">
              رسالة رقم <bdi dir="ltr">{message.number}</bdi>
            </p>
          </div>
          <span className={`msg-status msg-status--${message.status}`}>{message.statusLabel}</span>
        </div>
        <ol className="msg-thread__list" aria-live="polite">
          {message.messages.map((entry) => (
            <ThreadMessage key={entry.id} message={entry} />
          ))}
        </ol>
      </section>
      <ReplyForm id={message.id} onSent={(next) => setState({ status: 'success', message: next, error: null })} />
    </>
  );
}

/**
 * One conversation (/messages/<id>, signed in): the page a reply notification opens. The backend
 * only returns the signed-in customer's own conversations.
 */
export default function MessagePage() {
  useSeoOverride({ title: 'محادثتك مع دقة', noindex: true });
  const { id } = useParams();
  return (
    <SiteLayout>
      <div className="mydocs">
        <AccountTabs
          end={
            <ActionLink to={`${ROUTES.requests}?section=messages`} icon="arrow_forward" variant="outline" title="الرجوع إلى محادثاتك ورسائلك في طلباتي">
              كل محادثاتي
            </ActionLink>
          }
        />
        <Conversation key={id} id={id} />
      </div>
    </SiteLayout>
  );
}
