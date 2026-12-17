import { Link } from 'react-router-dom';

import { Icon } from '../../../design-system/Icon.jsx';
import { assetUrl } from '../../../features/catalog/catalog-utils.js';
import { AboutSections } from '../../about/AboutPage.jsx';
import { ImageField } from './AdminPickers.jsx';
import { Button, IconButton, SelectInput, TextInput } from './AdminUi.jsx';
import { contentErrorLookup, PageSectionsEditor } from './ContentPageEditor.jsx';
import { newId, toPayload } from './content-page-model.js';

/** Dashboard names of the header button destinations (backend SITE_LINK_TARGETS). */
export const SITE_LINK_LABELS = {
  contact: 'تواصل معنا',
  consultation: 'حجز استشارة (نموذج التواصل)',
  services: 'جميع الخدمات',
  'home-services': 'قسم الخدمات في الصفحة الرئيسية',
  'health-check': 'الفحص السريع',
  pricing: 'أسعارنا',
  articles: 'المقالات',
  about: 'من نحن',
  'calculator-tax': 'الآلة الحاسبة (الحاسبات الضريبية)',
  'financial-advisor': 'المستشار المالي',
  'financial-references': 'المراجع المالية والضريبية',
  register: 'إنشاء حساب',
  login: 'تسجيل الدخول',
  custom: 'رابط داخلي آخر في الموقع',
};
export const BUTTON_STYLE_LABELS = { primary: 'زر أساسي', secondary: 'زر ثانوي' };

export const newButton = () => ({ id: newId(), label: '', target: 'contact', style: 'primary', icon: '' });

/** Editor state -> API body: empty optional parts dropped. */
export function toSitePayload(content) {
  let hero = null;
  if (content.hero) {
    const { image, buttons = [], ...rest } = content.hero;
    hero = {
      ...rest,
      badge: rest.badge ?? '',
      subtitle: rest.subtitle ?? '',
      description: rest.description ?? '',
      ...(image?.url ? { image: { url: image.url, alt: image.alt ?? '' } } : {}),
      buttons: buttons.map(({ href, icon, ...button }) => ({
        ...button,
        ...(button.target === 'custom' ? { href: href ?? '' } : {}),
        ...(icon ? { icon } : {}),
      })),
    };
  }
  return { hero, sections: toPayload({ sections: content.sections }, false).sections };
}

function ButtonsEditor({ buttons, onChange, errorAt, config }) {
  const { heroLimits, linkTargets, buttonStyles, icons } = config;
  const update = (index, patch) => onChange(buttons.map((button, i) => (i === index ? { ...button, ...patch } : button)));
  const move = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= buttons.length) return;
    const next = [...buttons];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  return (
    <div className="adm-cms-blocks">
      <span className="adm-field__label">الأزرار</span>
      {buttons.length === 0 ? <p className="adm-muted">لا توجد أزرار في واجهة هذه الصفحة.</p> : null}
      {buttons.map((button, index) => {
        const err = (field) => errorAt(`buttons.${index}.${field}`);
        return (
          <div key={button.id} className="adm-cms-block">
            <div className="adm-cms-block__head">
              <strong>{`الزر ${(index + 1).toLocaleString('ar-EG')}`}</strong>
              <span className="adm-row adm-cms-tools">
                <IconButton icon="arrow_upward" label="نقل الزر لأعلى" onClick={() => move(index, -1)} disabled={index === 0} />
                <IconButton icon="arrow_downward" label="نقل الزر لأسفل" onClick={() => move(index, 1)} disabled={index === buttons.length - 1} />
                <IconButton icon="delete" label="حذف الزر" variant="danger" onClick={() => onChange(buttons.filter((_, i) => i !== index))} />
              </span>
            </div>
            <div className="adm-form__grid">
              <TextInput label="نص الزر" required value={button.label} maxLength={heroLimits.buttonLabel} onChange={(e) => update(index, { label: e.target.value })} error={err('label')} />
              <SelectInput label="وجهة الزر" value={button.target} onChange={(e) => update(index, { target: e.target.value })} error={err('target')}>
                {linkTargets.map((target) => (
                  <option key={target} value={target}>
                    {SITE_LINK_LABELS[target] ?? target}
                  </option>
                ))}
              </SelectInput>
              {button.target === 'custom' ? (
                <TextInput
                  label="الرابط الداخلي"
                  required
                  dir="ltr"
                  placeholder="/services"
                  hint="عنوان صفحة داخل موقع دقة يبدأ بـ / (لا تُقبل الروابط الخارجية)."
                  value={button.href ?? ''}
                  maxLength={heroLimits.href}
                  onChange={(e) => update(index, { href: e.target.value })}
                  error={err('href')}
                />
              ) : null}
              <SelectInput label="شكل الزر" value={button.style} onChange={(e) => update(index, { style: e.target.value })} error={err('style')}>
                {buttonStyles.map((style) => (
                  <option key={style} value={style}>
                    {BUTTON_STYLE_LABELS[style] ?? style}
                  </option>
                ))}
              </SelectInput>
              <SelectInput label="أيقونة الزر (اختيارية)" value={button.icon ?? ''} onChange={(e) => update(index, { icon: e.target.value })} error={err('icon')}>
                <option value="">بدون أيقونة</option>
                {icons.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </SelectInput>
            </div>
          </div>
        );
      })}
      {errorAt('buttons') ? (
        <p className="adm-field__error" role="alert">
          {errorAt('buttons')}
        </p>
      ) : null}
      <div>
        <Button variant="secondary" icon="add" onClick={() => onChange([...buttons, newButton()])} disabled={buttons.length >= heroLimits.buttons}>
          إضافة زر
        </Button>
      </div>
    </div>
  );
}

function HeroEditor({ hero, onChange, errorAt, config }) {
  const L = config.heroLimits;
  const set = (patch) => onChange({ ...hero, ...patch });
  const text = (field, label, max, extra = {}) => (
    <TextInput label={label} value={hero[field] ?? ''} maxLength={max} onChange={(e) => set({ [field]: e.target.value })} error={errorAt(field)} {...extra} />
  );
  return (
    <section className="adm-card adm-stack" aria-labelledby="site-hero-fields">
      <h2 id="site-hero-fields" className="adm-card__title">
        واجهة الصفحة
      </h2>
      <div className="adm-form__grid">
        {text('title', 'العنوان الرئيسي', L.heroTitle, { required: true, hint: 'عنوان الصفحة الظاهر للزوار (H1).' })}
        {text('badge', 'الشارة (اختيارية)', L.badge, { hint: 'نص قصير يظهر فوق العنوان.' })}
      </div>
      {text('subtitle', 'العنوان الفرعي', L.heroSubtitle, { multiline: true, rows: 2 })}
      {text('description', 'الوصف (اختياري)', L.heroDescription, { multiline: true, rows: 3, hint: 'فقرة إضافية تحت العنوان الفرعي.' })}
      <div className="adm-form__grid">
        <ImageField
          label="صورة الواجهة (اختيارية)"
          value={hero.image?.url ?? ''}
          onChange={(url) => set({ image: { url, alt: hero.image?.alt ?? '' } })}
          error={errorAt('image.url')}
          wide
        />
        <TextInput
          label="وصف الصورة"
          hint="مطلوب عند وجود صورة."
          value={hero.image?.alt ?? ''}
          maxLength={L.imageAlt}
          onChange={(e) => set({ image: { url: hero.image?.url ?? '', alt: e.target.value } })}
          error={errorAt('image.alt')}
        />
      </div>
      <ButtonsEditor buttons={hero.buttons ?? []} onChange={(buttons) => set({ buttons })} errorAt={errorAt} config={config} />
    </section>
  );
}

export function SitePageEditor({ page, content, onChange, errors, config, open, onToggle, onDeleteSection, onAddSection }) {
  const err = contentErrorLookup(errors);
  return (
    <div className="adm-stack">
      {page.heroManagedIn ? (
        <section className="adm-card adm-stack" aria-labelledby="site-hero-fields">
          <h2 id="site-hero-fields" className="adm-card__title">
            واجهة الصفحة
          </h2>
          <p className="adm-muted">{`عنوان هذه الصفحة ونصوص واجهتها تُدار من «${page.heroManagedIn.label}»، ولا تتكرر هنا. يمكنك إضافة أقسام إضافية تظهر أسفل محتوى الصفحة.`}</p>
          <div>
            <Link className="adm-btn adm-btn--secondary" to={page.heroManagedIn.path} title={`فتح ${page.heroManagedIn.label}`}>
              <Icon name="open_in_new" size={18} />
              {`فتح ${page.heroManagedIn.label}`}
            </Link>
          </div>
        </section>
      ) : (
        <HeroEditor hero={content.hero} onChange={(hero) => onChange({ ...content, hero })} errorAt={(path) => err(`hero.${path}`)} config={config} />
      )}
      {err('hero') ? (
        <p className="adm-field__error" role="alert">
          {err('hero')}
        </p>
      ) : null}
      <PageSectionsEditor
        title="أقسام إضافية"
        content={content}
        onChange={onChange}
        errors={errors}
        config={config}
        open={open}
        onToggle={onToggle}
        onDeleteSection={onDeleteSection}
        onAddSection={onAddSection}
        sectionTypes={page.sectionTypes ?? config.sectionTypes}
      />
    </div>
  );
}

/** Draft preview with the website's من نحن designs (header band + sections). */
export function SitePagePreview({ content }) {
  const hero = content.hero;
  const image = hero?.image?.url ? assetUrl(hero.image.url) : '';
  if (!hero && !content.sections.length) return <p className="adm-card adm-muted">لا توجد أقسام لعرضها.</p>;
  return (
    <div className="adm-cms-preview about-page" dir="rtl">
      <div className="about-page__inner">
        {hero ? (
          <section className={`about-hero${image ? '' : ' about-hero--text'}`}>
            <div className="about-hero__text">
              {hero.badge ? (
                <span className="about-hero__badge">
                  <Icon name="verified" size={14} />
                  <span>{hero.badge}</span>
                </span>
              ) : null}
              <h2 className="about-hero__title">{hero.title}</h2>
              {hero.subtitle ? <p className="about-hero__subtitle">{hero.subtitle}</p> : null}
              {hero.description ? <p className="about-hero__subtitle">{hero.description}</p> : null}
              {hero.buttons?.length ? (
                <div className="sp-buttons">
                  {hero.buttons.map((button) => (
                    <span key={button.id} className={`site-button site-button--${button.style === 'primary' ? 'primary' : 'soft'}`}>
                      {button.icon ? <Icon name={button.icon} size={18} /> : null}
                      {button.label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            {image ? (
              <div className="about-hero__media">
                <img src={image} alt={hero.image.alt || hero.title} />
              </div>
            ) : null}
          </section>
        ) : null}
        <AboutSections sections={content.sections} withPageHeading={false} />
      </div>
    </div>
  );
}
