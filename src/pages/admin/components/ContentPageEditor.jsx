import { Icon } from '../../../design-system/Icon.jsx';
import { IconPicker, ImageField } from './AdminPickers.jsx';
import { Button, Chip, IconButton, SelectInput, Switch, TextInput } from './AdminUi.jsx';
import { BLOCK_LABELS, CTA_LABELS, LEGAL_SECTION, LIST_STYLE_LABELS, newBlock, newFeature, SECTION_LABELS, TONE_LABELS } from './content-page-model.js';

/**
 * Editor of a managed content page ("إدارة الصفحات"): the page fields, then its sections, each
 * with the fields of its design component. Sections and blocks can be added, edited, reordered
 * and deleted; everything is plain text with the backend's limits, so the published page always
 * keeps the approved design. Field errors come from the backend (paths like
 * "content.sections.2.blocks.0.text") and are shown next to their field.
 */

const move = (list, index, delta) => {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};

/** Reorder / delete tools of a section, block or card. */
function ItemTools({ index, count, onMove, onDelete, what }) {
  return (
    <span className="adm-row adm-cms-tools">
      <IconButton icon="arrow_upward" label={`نقل ${what} لأعلى`} onClick={() => onMove(-1)} disabled={index === 0} />
      <IconButton icon="arrow_downward" label={`نقل ${what} لأسفل`} onClick={() => onMove(1)} disabled={index === count - 1} />
      <IconButton icon="delete" label={`حذف ${what}`} variant="danger" onClick={onDelete} />
    </span>
  );
}

// ---------------------------------------------------------------- blocks

function BlockFields({ block, onChange, error, limits }) {
  const set = (patch) => onChange({ ...block, ...patch });
  switch (block.type) {
    case 'paragraph':
      return (
        <TextInput
          label="نص الفقرة"
          required
          multiline
          rows={5}
          hint="سطر فارغ يبدأ فقرة جديدة."
          value={block.text}
          maxLength={limits.paragraph}
          onChange={(e) => set({ text: e.target.value })}
          error={error('text')}
        />
      );
    case 'heading':
      return <TextInput label="العنوان الفرعي" required value={block.text} maxLength={limits.blockHeading} onChange={(e) => set({ text: e.target.value })} error={error('text')} />;
    case 'note':
      return <TextInput label="نص الملاحظة" required multiline rows={3} value={block.text} maxLength={limits.note} onChange={(e) => set({ text: e.target.value })} error={error('text')} />;
    case 'list':
      return (
        <div className="adm-form__grid">
          <SelectInput label="شكل القائمة" value={block.style} onChange={(e) => set({ style: e.target.value })} error={error('style')}>
            {Object.entries(LIST_STYLE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectInput>
          <TextInput
            label="عناصر القائمة"
            required
            multiline
            rows={5}
            hint={`عنصر في كل سطر (حتى ${limits.listItems} عنصراً).`}
            value={block.items.join('\n')}
            onChange={(e) => set({ items: e.target.value.split('\n') })}
            error={error('items')}
          />
        </div>
      );
    case 'image':
      return (
        <div className="adm-stack adm-stack--sm">
          <ImageField label="الصورة" value={block.url} onChange={(url) => set({ url })} error={error('url')} wide />
          <div className="adm-form__grid">
            <TextInput label="وصف الصورة" required hint="يقرؤه قارئ الشاشة وتستخدمه محركات البحث." value={block.alt} maxLength={limits.imageAlt} onChange={(e) => set({ alt: e.target.value })} error={error('alt')} />
            <TextInput label="تعليق تحت الصورة (اختياري)" value={block.caption ?? ''} maxLength={limits.caption} onChange={(e) => set({ caption: e.target.value })} error={error('caption')} />
          </div>
        </div>
      );
    default:
      return <p className="adm-muted">نوع محتوى غير مدعوم في المحرر.</p>;
  }
}

function BlocksEditor({ blocks, onChange, errorAt, limits, blockTypes }) {
  const update = (index, block) => onChange(blocks.map((b, i) => (i === index ? block : b)));
  return (
    <div className="adm-cms-blocks">
      <span className="adm-field__label">المحتوى</span>
      {blocks.length === 0 ? <p className="adm-muted">لا يوجد محتوى في هذا القسم بعد.</p> : null}
      {blocks.map((block, index) => {
        const meta = BLOCK_LABELS[block.type] ?? { label: block.type, icon: 'help' };
        // A list's error may concern one line (items.3): shown on the list field.
        const err = (field) => (field === 'items' ? errorAt(`blocks.${index}.items*`) : errorAt(`blocks.${index}.${field}`));
        return (
          <div key={block.id} className="adm-cms-block">
            <div className="adm-cms-block__head">
              <span className="adm-row">
                <Icon name={meta.icon} size={18} />
                <strong>{meta.label}</strong>
              </span>
              <ItemTools
                index={index}
                count={blocks.length}
                what={meta.label}
                onMove={(delta) => onChange(move(blocks, index, delta))}
                onDelete={() => onChange(blocks.filter((_, i) => i !== index))}
              />
            </div>
            <BlockFields block={block} onChange={(next) => update(index, next)} error={err} limits={limits} />
          </div>
        );
      })}
      {errorAt('blocks') ? (
        <p className="adm-field__error" role="alert">
          {errorAt('blocks')}
        </p>
      ) : null}
      <div className="adm-row adm-row--wrap">
        {blockTypes.map((type) => (
          <Button key={type} variant="secondary" icon={BLOCK_LABELS[type]?.icon ?? 'add'} onClick={() => onChange([...blocks, newBlock(type)])} disabled={blocks.length >= limits.blocks}>
            {`إضافة ${BLOCK_LABELS[type]?.label ?? type}`}
          </Button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- sections

function FeaturesEditor({ items, onChange, errorAt, limits, icons }) {
  const update = (index, patch) => onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  return (
    <div className="adm-cms-blocks">
      <span className="adm-field__label">البطاقات (تُرقّم تلقائياً)</span>
      {items.map((item, index) => {
        const err = (field) => errorAt(`items.${index}.${field}`);
        return (
          <div key={item.id} className="adm-cms-block">
            <div className="adm-cms-block__head">
              <strong>{`البطاقة ${index + 1}`}</strong>
              <ItemTools
                index={index}
                count={items.length}
                what="البطاقة"
                onMove={(delta) => onChange(move(items, index, delta))}
                onDelete={() => onChange(items.filter((_, i) => i !== index))}
              />
            </div>
            <div className="adm-form__grid">
              <TextInput label="العنوان" required value={item.title} maxLength={limits.featureTitle} onChange={(e) => update(index, { title: e.target.value })} error={err('title')} />
              <SelectInput label="لون الأيقونة" value={item.tone} onChange={(e) => update(index, { tone: e.target.value })} error={err('tone')}>
                {Object.entries(TONE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectInput>
              <IconPicker value={item.icon} onChange={(icon) => update(index, { icon })} error={err('icon')} icons={icons} />
              <TextInput label="النص" multiline rows={4} value={item.text} maxLength={limits.featureText} onChange={(e) => update(index, { text: e.target.value })} error={err('text')} />
            </div>
          </div>
        );
      })}
      {errorAt('items') ? (
        <p className="adm-field__error" role="alert">
          {errorAt('items')}
        </p>
      ) : null}
      <div>
        <Button variant="secondary" icon="add" onClick={() => onChange([...items, newFeature()])} disabled={items.length >= limits.features}>
          إضافة بطاقة
        </Button>
      </div>
    </div>
  );
}

function SectionFields({ section, onChange, errorAt, config, legal }) {
  const { limits, icons } = config;
  const set = (patch) => onChange({ ...section, ...patch });
  const text = (field, label, max, extra = {}) => (
    <TextInput label={label} value={section[field] ?? ''} maxLength={max} onChange={(e) => set({ [field]: e.target.value })} error={errorAt(field)} {...extra} />
  );

  switch (section.type) {
    case 'hero':
      return (
        <div className="adm-stack">
          <div className="adm-form__grid">
            {text('title', 'العنوان الرئيسي', limits.sectionTitle, { required: true })}
            {text('badge', 'الشارة (اختياري)', limits.badge, { hint: 'نص قصير يظهر في الشارة البرتقالية.' })}
          </div>
          {text('subtitle', 'النص التعريفي', limits.sectionSubtitle, { multiline: true, rows: 3 })}
          <div className="adm-form__grid">
            <ImageField label="صورة الواجهة (اختيارية)" value={section.image?.url ?? ''} onChange={(url) => set({ image: { url, alt: section.image?.alt ?? '' } })} error={errorAt('image.url')} wide />
            <TextInput
              label="وصف الصورة"
              hint="مطلوب عند وجود صورة."
              value={section.image?.alt ?? ''}
              maxLength={limits.imageAlt}
              onChange={(e) => set({ image: { url: section.image?.url ?? '', alt: e.target.value } })}
              error={errorAt('image.alt')}
            />
          </div>
        </div>
      );
    case 'content':
      return (
        <div className="adm-stack">
          <div className="adm-form__grid">
            {text('title', legal ? 'عنوان البند' : 'عنوان القسم', limits.sectionTitle, { required: true })}
            {legal ? (
              <Switch checked={Boolean(section.highlight)} onChange={(highlight) => set({ highlight })} label="بند بارز" description="يظهر بإطار برتقالي وأيقونة تنبيه." />
            ) : (
              <IconPicker value={section.icon} onChange={(icon) => set({ icon })} error={errorAt('icon')} icons={icons} />
            )}
          </div>
          <BlocksEditor
            blocks={section.blocks ?? []}
            onChange={(blocks) => set({ blocks })}
            errorAt={errorAt}
            limits={limits}
            blockTypes={config.blockTypes}
          />
        </div>
      );
    case 'features':
      return (
        <div className="adm-stack">
          {text('title', 'عنوان القسم', limits.sectionTitle, { required: true })}
          <FeaturesEditor items={section.items ?? []} onChange={(items) => set({ items })} errorAt={errorAt} limits={limits} icons={icons} />
        </div>
      );
    case 'spotlight':
      return (
        <div className="adm-stack">
          <div className="adm-form__grid">
            {text('badge', 'عنوان صغير (اختياري)', limits.badge, { hint: 'يظهر بالبرتقالي أعلى القسم.' })}
            {text('title', 'الاسم أو العنوان', limits.name, { required: true })}
          </div>
          {text('subtitle', 'الوصف', limits.sectionSubtitle, { multiline: true, rows: 3 })}
          <div className="adm-form__grid">
            <IconPicker value={section.icon} onChange={(icon) => set({ icon })} error={errorAt('icon')} icons={icons} />
            {text('footnote', 'السطر الختامي (اختياري)', limits.sectionSubtitle, { multiline: true, rows: 3 })}
          </div>
          <div className="adm-form__grid">
            <TextInput
              label="نص الزر (اتركه فارغاً لإخفاء الزر)"
              value={section.cta?.label ?? ''}
              maxLength={limits.ctaLabel}
              onChange={(e) => set({ cta: { target: section.cta?.target ?? 'contact', label: e.target.value } })}
              error={errorAt('cta.label')}
            />
            <SelectInput
              label="وجهة الزر"
              value={section.cta?.target ?? 'contact'}
              onChange={(e) => set({ cta: { label: section.cta?.label ?? '', target: e.target.value } })}
              error={errorAt('cta.target')}>
              {config.ctaTargets.map((target) => (
                <option key={target} value={target}>
                  {CTA_LABELS[target] ?? target}
                </option>
              ))}
            </SelectInput>
          </div>
        </div>
      );
    default:
      return <p className="adm-muted">نوع قسم غير مدعوم في المحرر.</p>;
  }
}

/** Count of errors under a section (to flag collapsed sections). */
const errorsUnder = (errors, prefix) => Object.keys(errors).filter((key) => key === prefix || key.startsWith(`${prefix}.`)).length;

/**
 * @param {{ page: object, content: object, onChange: (content: object) => void, errors: Record<string, string>,
 *   config: object, open: Set<string>, onToggle: (id: string) => void, onDeleteSection: (index: number) => void }} props
 */
export function ContentPageEditor({ page, content, onChange, errors, config, open, onToggle, onDeleteSection, onAddSection }) {
  // Legal-layout design (numbered clauses): the legal documents and any page created with that layout.
  const legal = page.layout ? page.layout === 'legal' : page.legal;
  const { limits } = config;
  /** Error of a field; "path*" = the first error at or under that path. */
  const err = (path) => {
    if (!path.endsWith('*')) return errors[`content.${path}`];
    const prefix = `content.${path.slice(0, -1)}`;
    const key = Object.keys(errors).find((k) => k === prefix || k.startsWith(`${prefix}.`));
    return key ? errors[key] : undefined;
  };
  const setField = (field) => (e) => onChange({ ...content, [field]: e.target.value });
  const setSection = (index, section) => onChange({ ...content, sections: content.sections.map((s, i) => (i === index ? section : s)) });
  const sectionTypes = page.sectionTypes ?? ['content'];

  return (
    <div className="adm-stack">
      <section className="adm-card adm-stack" aria-labelledby="cms-page-fields">
        <h2 id="cms-page-fields" className="adm-card__title">
          بيانات الصفحة
        </h2>
        <div className="adm-form__grid">
          <TextInput label="اسم الصفحة" required hint="يظهر في مسار التنقل وعنوان المتصفح والتطبيق." value={content.title} maxLength={limits.title} onChange={setField('title')} error={err('title')} />
          <TextInput
            label="ملخص قصير"
            hint={legal ? 'يظهر في بطاقة "وثيقة ذات صلة" على الوثيقة الأخرى، ووصفاً لمحركات البحث.' : 'يُستخدم وصفاً للصفحة في محركات البحث عند عدم تحديده في SEO.'}
            value={content.summary}
            maxLength={limits.summary}
            onChange={setField('summary')}
            error={err('summary')}
          />
          {legal ? (
            <>
              <TextInput label="العنوان الرئيسي للوثيقة" value={content.heading} maxLength={limits.heading} onChange={setField('heading')} error={err('heading')} />
              <TextInput label="عنوان فهرس البنود" value={content.tocHeading} maxLength={limits.tocHeading} onChange={setField('tocHeading')} error={err('tocHeading')} />
              <TextInput
                label="سطر حالة الوثيقة"
                hint="يظهر تحت تاريخ آخر تحديث. اتركه فارغاً لعرض عدد البنود."
                value={content.statusNote}
                maxLength={limits.statusNote}
                onChange={setField('statusNote')}
                error={err('statusNote')}
              />
            </>
          ) : null}
        </div>
        {legal ? <TextInput label="المقدمة" multiline rows={3} value={content.intro} maxLength={limits.intro} onChange={setField('intro')} error={err('intro')} /> : null}
      </section>

      <section className="adm-stack" aria-labelledby="cms-sections">
        <div className="adm-card__head adm-cms-sections-head">
          <h2 id="cms-sections" className="adm-card__title">
            {legal ? 'بنود الوثيقة' : 'أقسام الصفحة'} ({content.sections.length.toLocaleString('ar-EG')})
          </h2>
        </div>
        {err('sections') ? (
          <p className="adm-field__error" role="alert">
            {err('sections')}
          </p>
        ) : null}
        {content.sections.length === 0 ? <p className="adm-card adm-muted">لا توجد أقسام. أضف قسماً للبدء.</p> : null}

        {content.sections.map((section, index) => {
          const meta = legal ? LEGAL_SECTION : SECTION_LABELS[section.type] ?? { label: section.type, icon: 'help' };
          const expanded = open.has(section.id);
          const problems = errorsUnder(errors, `content.sections.${index}`);
          const bodyId = `cms-section-${section.id}`;
          return (
            <article key={section.id} className={`adm-card adm-cms-section${problems ? ' has-error' : ''}`}>
              <div className="adm-cms-section__head">
                <button type="button" className="adm-cms-section__toggle" aria-expanded={expanded} aria-controls={bodyId} onClick={() => onToggle(section.id)}>
                  <Icon name={expanded ? 'expand_less' : 'expand_more'} size={20} />
                  <span className="adm-cms-section__num">{(index + 1).toLocaleString('ar-EG')}</span>
                  <Chip tone="navy" icon={meta.icon}>
                    {meta.label}
                  </Chip>
                  <span className="adm-cms-section__title">{section.title?.trim() || 'بدون عنوان'}</span>
                  {problems ? (
                    <Chip tone="danger" icon="error">
                      {`${problems.toLocaleString('ar-EG')} خطأ`}
                    </Chip>
                  ) : null}
                </button>
                <ItemTools
                  index={index}
                  count={content.sections.length}
                  what={meta.label}
                  onMove={(delta) => onChange({ ...content, sections: move(content.sections, index, delta) })}
                  onDelete={() => onDeleteSection(index)}
                />
              </div>
              {expanded ? (
                <div id={bodyId} className="adm-cms-section__body">
                  {err(`sections.${index}.type`) ? (
                    <p className="adm-field__error" role="alert">
                      {err(`sections.${index}.type`)}
                    </p>
                  ) : null}
                  <SectionFields
                    section={section}
                    legal={legal}
                    config={config}
                    onChange={(next) => setSection(index, next)}
                    errorAt={(path) => err(`sections.${index}.${path}`)}
                  />
                </div>
              ) : null}
            </article>
          );
        })}

        <div className="adm-card adm-stack adm-cms-add">
          <span className="adm-field__label">{legal ? 'إضافة بند' : 'إضافة قسم'}</span>
          <div className="adm-cms-add__grid">
            {sectionTypes.map((type) => {
              const meta = legal ? LEGAL_SECTION : SECTION_LABELS[type];
              return (
                <button
                  key={type}
                  type="button"
                  className="adm-cms-add__item"
                  onClick={() => onAddSection(type)}
                  disabled={content.sections.length >= limits.sections}>
                  <Icon name={meta?.icon ?? 'add'} size={22} />
                  <span className="adm-cms-add__label">{meta?.label ?? type}</span>
                  <span className="adm-cms-add__hint">{meta?.hint}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
