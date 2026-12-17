import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link, useLocation, useSearchParams } from 'react-router-dom';

import { contactApi } from '../../api/contact/index.js';
import { FormAlert } from '../../components/shared/AuthBits.jsx';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/shared/Skeleton.jsx';
import { PhoneInput, SelectField, TextArea, TextField } from '../../components/ui/index.js';
import { useAuth } from '../../context/auth/auth-context.js';
import { Icon } from '../../design-system/Icon.jsx';
import { useServiceTree } from '../../features/catalog/catalog-store.js';
import { useContactInfo } from '../../features/contact/contact-store.js';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import { SiteLayout } from '../../layouts/SiteLayout.jsx';
import { SiteButtons, SiteHeroImage, SiteHeroStatus, SiteHeroText, SitePageSections } from '../../features/content-pages/SitePageParts.jsx';
import { useSitePage } from '../../features/content-pages/site-pages-store.js';
import { messagePath, ROUTES } from '../../routes/routeConfig.js';
import { newClientKey } from '../../utils/client-key.js';
import { CONTACT_MESSAGE_MAX, contactSchema } from '../../utils/contact-schemas.js';
import { fullNameOf, localPhone } from '../../utils/profile-schemas.js';
import { CatalogError } from '../services/ServiceBits.jsx';

const APPOINTMENT_TOPIC = 'appointment';

function findService(services, id) {
  for (const service of services) {
    if (service.id === id) return service;
    const child = findService(service.children ?? [], id);
    if (child) return child;
  }
  return null;
}

/** The details field, brought into view by "حجز موعد". */
const DETAILS_ID = 'contact-details';

/** What the visitor can ask for: the subjects, the main services, and the service they came from. */
function requestOptions(topics, services, requested) {
  const options = [
    { value: '', label: 'اختر نوع الخدمة' },
    ...topics.map((topic) => ({ value: `topic:${topic.value}`, label: topic.label })),
    ...services.map((service) => ({ value: `service:${service.id}`, label: service.title })),
  ];
  if (requested.startsWith('service:') && !options.some((option) => option.value === requested)) {
    const service = findService(services, requested.slice('service:'.length));
    if (service) options.push({ value: requested, label: service.title });
  }
  return options;
}

function MethodCard({ icon, tone, title, children, action }) {
  return (
    <article className="contact-method">
      <div className="contact-method__head">
        <span className={`contact-method__icon contact-method__icon--${tone}`} aria-hidden="true">
          <Icon name={icon} size={24} />
        </span>
        <div className="contact-method__copy">
          <h2 className="contact-method__title">{title}</h2>
          {children}
        </div>
      </div>
      {action}
    </article>
  );
}

/** The values of one channel (an admin can add several); each one is a link. */
function ChannelValues({ items, external = false }) {
  return items.map((item) => (
    <p key={item.id} className="contact-method__value">
      {item.label ? <span>{item.label}: </span> : null}
      <a title={`${item.label ?? 'تواصل'}: ${item.value}`} href={item.href} {...(external && { target: '_blank', rel: 'noopener noreferrer' })}>
        <bdi dir="ltr">{item.value}</bdi>
      </a>
    </p>
  ));
}

function ContactMethods({ info, onVisit }) {
  const { phones, whatsapp, emails, address } = info;
  return (
    <div className="contact-methods">
      {phones.length ? (
        <MethodCard
          icon="call"
          tone="orange"
          title="الاتصال الهاتفي"
          action={
            <a title={`الاتصال بمكتب دقة على ${phones[0].value}`} className="contact-method__action" href={phones[0].href}>
              اتصل الآن
            </a>
          }>
          <ChannelValues items={phones} />
        </MethodCard>
      ) : null}
      {whatsapp.length ? (
        <MethodCard
          icon="chat"
          tone="green"
          title="WhatsApp"
          action={
            <a title="بدء محادثة واتساب مع مكتب دقة في نافذة جديدة" className="contact-method__action contact-method__action--green" href={whatsapp[0].href} target="_blank" rel="noopener noreferrer">
              محادثة فورية
            </a>
          }>
          <ChannelValues items={whatsapp} external />
        </MethodCard>
      ) : null}
      {emails.length ? (
        <MethodCard
          icon="mail"
          tone="navy"
          title="البريد الإلكتروني"
          action={
            <a title={`مراسلة مكتب دقة على ${emails[0].value}`} className="contact-method__action" href={emails[0].href}>
              إرسال بريد
            </a>
          }>
          <ChannelValues items={emails} />
        </MethodCard>
      ) : null}
      {address ? (
        <MethodCard
          icon="location_on"
          tone="orange"
          title="زيارة المكتب"
          action={
            <button type="button" className="contact-method__action" onClick={onVisit}>
              حجز موعد
            </button>
          }>
          <p className="contact-method__value">
            {address.mapUrl ? (
              <a title="عرض عنوان مكتب دقة على الخريطة في نافذة جديدة" href={address.mapUrl} target="_blank" rel="noopener noreferrer">
                {address.text}
              </a>
            ) : (
              address.text
            )}
          </p>
        </MethodCard>
      ) : null}
    </div>
  );
}

const hasMethods = (info) => Boolean(info.phones.length || info.whatsapp.length || info.emails.length || info.address);

/** "ابعتلنا استفسارك": name, phone, email (optional), the request and its details. */
function ContactForm({ options, requested, visitKey, focusDetails, user, onSent }) {
  const attempt = useRef({ content: '', key: '' });
  const { form, field, submit, submitting, formError } = useAuthForm({
    schema: contactSchema,
    defaultValues: { name: fullNameOf(user), phone: localPhone(user?.phone), email: user?.email ?? '', request: requested, message: '' },
    apiFields: ['name', 'phone', 'email', 'request', 'message'],
    invalidMessage: 'يرجى تصحيح الحقول المحددة',
    onValid: async (values) => {
      const [kind, value] = values.request.split(':');
      const body = {
        name: values.name.trim(),
        phone: values.phone.trim(),
        ...(values.email.trim() && { email: values.email.trim() }),
        ...(kind === 'service' ? { serviceId: value } : { topic: value }),
        message: values.message.trim(),
      };
      // The same content sent again (a retry after a lost answer) keeps its key: saved once.
      const content = JSON.stringify(body);
      if (attempt.current.content !== content) attempt.current = { content, key: newClientKey() };
      try {
        const { message } = await contactApi.send({ clientKey: attempt.current.key, ...body });
        onSent(message);
      } catch (error) {
        const requestError = error?.fieldErrors?.serviceId ?? error?.fieldErrors?.topic;
        if (requestError) error.fieldErrors.request = requestError;
        throw error;
      }
    },
  });

  // Another booking button used while the form is open ("حجز موعد", the header): only the request changes.
  const { setValue, setFocus } = form;
  useEffect(() => {
    if (requested) setValue('request', requested, { shouldValidate: true });
  }, [requested, visitKey, setValue]);

  // "حجز موعد": the customer goes straight to "تفاصيل الاستفسار" to write when they want to come.
  useEffect(() => {
    if (!focusDetails) return undefined;
    const timer = window.setTimeout(() => {
      document.getElementById(DETAILS_ID)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFocus('message', { preventScroll: true });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [focusDetails, visitKey, setFocus]);
  const request = useWatch({ control: form.control, name: 'request' });

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      <div className="contact-form__row">
        <TextField label="الاسم بالكامل" placeholder="أدخل اسمك بالكامل" autoComplete="name" maxLength={100} {...field('name')} />
        <PhoneInput label="رقم الموبايل" placeholder="01XXXXXXXXX" {...field('phone')} />
      </div>
      <div className="contact-form__row">
        <TextField
          label="البريد الإلكتروني (اختياري)"
          placeholder="name@company.com"
          type="email"
          inputMode="email"
          autoComplete="email"
          valueDir="ltr"
          maxLength={254}
          {...field('email')}
        />
        <SelectField label="نوع الخدمة المطلوبة" options={options} {...field('request')} value={request} />
      </div>
      <div id={DETAILS_ID}>
        <TextArea label="تفاصيل الاستفسار" placeholder={focusDetails ? 'اكتب اليوم والوقت المناسبين لزيارتك وسبب الموعد...' : 'اكتب تفاصيل استفسارك هنا...'} rows={4} maxLength={CONTACT_MESSAGE_MAX} {...field('message')} />
      </div>
      {user ? null : <p className="contact-form__hint">اكتب بريدك الإلكتروني لو حابب يوصلك الرد عليه، أو سجّل الدخول لمتابعة المحادثة من حسابك.</p>}
      <FormAlert message={formError} />
      <div className="contact-form__actions">
        <button type="submit" className="contact-form__submit" disabled={submitting} aria-busy={submitting || undefined}>
          <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال الرسالة'}</span>
          {submitting ? <span className="dqa-spinner" aria-hidden="true" /> : <Icon name="send" size={20} />}
        </button>
      </div>
    </form>
  );
}

function ContactSuccess({ message, onAgain }) {
  const titleRef = useRef(null);
  useEffect(() => titleRef.current?.focus(), []);
  return (
    <section className="contact-success" aria-labelledby="contact-success-title">
      <span className="contact-success__icon" aria-hidden="true">
        <Icon name="check_circle" size={48} />
      </span>
      <div className="contact-success__copy">
        <h2 id="contact-success-title" ref={titleRef} tabIndex={-1} className="contact-success__title">
          تم إرسال رسالتك بنجاح
        </h2>
        <p className="contact-success__text">شكراً لتواصلك مع فريق دقة. تم استلام استفسارك بنجاح وسيقوم أحد مستشارينا بالتواصل معك قريباً.</p>
        <p className="contact-success__number">
          رقم الرسالة: <bdi dir="ltr">{message.number}</bdi>
          {message.id ? (
            <>
              {' — '}
              <Link title="فتح محادثتك مع فريق دقة" to={messagePath(message.id)}>متابعة المحادثة</Link>
            </>
          ) : null}
        </p>
      </div>
      <div className="contact-success__actions">
        <Link title="الرجوع إلى الصفحة الرئيسية بعد إرسال رسالتك" to={ROUTES.home} className="contact-success__btn contact-success__btn--primary">
          العودة للرئيسية
        </Link>
        <button type="button" className="contact-success__btn" onClick={onAgain}>
          إرسال استفسار آخر
        </button>
      </div>
    </section>
  );
}

function ContactSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل بيانات التواصل" className="contact-grid contact-grid--form">
      <div className="contact-card">
        <SkeletonText lineHeight={28} width="45%" />
        <Skeleton height={50} radius={12} />
        <Skeleton height={50} radius={12} />
        <Skeleton height={120} radius={12} />
        <Skeleton width={180} height={48} radius={12} />
      </div>
    </SkeletonGroup>
  );
}

export default function ContactPage() {
  const { status, user } = useAuth();
  const info = useContactInfo();
  const services = useServiceTree();
  // Header and extra sections from "إدارة الصفحات" (page "contact").
  const managed = useSitePage('contact');
  const hero = managed.data?.hero;
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [sent, setSent] = useState(null);

  const serviceId = params.get('service');
  const topic = params.get('topic');
  const tree = services.data ?? [];
  const topics = info.data?.topics ?? [];
  // Unknown or no longer offered: nothing is selected, the visitor chooses.
  let requested = '';
  if (serviceId) requested = findService(tree, serviceId) ? `service:${serviceId}` : '';
  else if (topics.some((item) => item.value === topic)) requested = `topic:${topic}`;

  const ready = Boolean(info.data) && !services.loading && status !== 'loading';
  // The confirmation belongs to this visit: a booking button clicked after it opens a new form.
  const done = sent?.visit === location.key ? sent.message : null;

  const bookVisit = () => {
    setParams({ topic: APPOINTMENT_TOPIC }, { replace: true, preventScrollReset: true });
  };

  let body;
  if (done) body = <ContactSuccess message={done} onAgain={() => setSent(null)} />;
  else if (info.error && !info.data) body = <CatalogError error={info.error} onRetry={info.retry} />;
  else if (!ready) body = <ContactSkeleton />;
  else {
    body = (
      <div className={`contact-grid${hasMethods(info.data) ? '' : ' contact-grid--form'}`}>
        {hasMethods(info.data) ? <ContactMethods info={info.data} onVisit={bookVisit} /> : null}
        <section className="contact-card" aria-labelledby="contact-form-title">
          <div className="contact-card__head">
            <Icon name="edit_note" size={24} />
            <h2 id="contact-form-title">ابعتلنا استفسارك</h2>
          </div>
          <ContactForm
            key={user?.id ?? 'guest'}
            options={requestOptions(topics, tree, requested)}
            requested={requested}
            visitKey={location.key}
            focusDetails={topic === APPOINTMENT_TOPIC && !serviceId}
            user={user}
            onSent={(message) => {
              setSent({ message, visit: location.key });
              window.scrollTo({ top: 0 });
            }}
          />
        </section>
      </div>
    );
  }

  return (
    <SiteLayout>
      <div className="contact-page">
        <section className="contact-hero" aria-labelledby={hero ? 'contact-title' : undefined}>
          {hero ? (
            <>
              {hero.badge ? <span className="contact-hero__label">{hero.badge}</span> : null}
              <h1 id="contact-title" className="contact-hero__title">
                {hero.title}
              </h1>
              <SiteHeroText hero={hero} subtitleClass="contact-hero__text" />
              <SiteButtons buttons={hero.buttons} />
              <SiteHeroImage image={hero.image} />
            </>
          ) : (
            <SiteHeroStatus resource={managed} />
          )}
        </section>
        {body}
        <SitePageSections page={managed.data} />
      </div>
    </SiteLayout>
  );
}
