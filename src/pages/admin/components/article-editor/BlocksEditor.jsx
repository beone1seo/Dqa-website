import { Icon } from '../../../../design-system/Icon.jsx';
import { Button, IconButton, TextInput } from '../AdminUi.jsx';
import { ArticleImagePicker } from './ArticleImagePicker.jsx';
import { LIMITS, newBlock } from './article-editor-utils.js';
import { RichParagraph } from './RichParagraph.jsx';

const TYPE_LABELS = { heading: 'عنوان فرعي (H2)', paragraph: 'فقرة', image: 'صورة' };
const TYPE_ICONS = { heading: 'title', paragraph: 'notes', image: 'image' };

/**
 * The article's content: an ordered list of elements (H2 sub-headings, paragraphs with bold text
 * and links, images with alternative text and caption). Each element can be edited, moved, or
 * deleted; new elements are added at the end or right after any element. The H1 is the article's
 * own H1 field (one per page), never a content element.
 */
export function BlocksEditor({ blocks, onChange, errors, linkTargets, readOnly = false }) {
  const update = (index, patch) => onChange(blocks.map((block, i) => (i === index ? { ...block, ...patch } : block)));
  const move = (index, step) => {
    const next = [...blocks];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };
  const insert = (index, type) => {
    const next = [...blocks];
    next.splice(index, 0, newBlock(type));
    onChange(next);
  };
  const remove = (index) => onChange(blocks.filter((_, i) => i !== index));
  const full = blocks.length >= LIMITS.blocks;

  const adders = (index, compact) => (
    <div className={`adm-blocks__add${compact ? ' adm-blocks__add--compact' : ''}`} role="group" aria-label="إضافة عنصر">
      {['heading', 'paragraph', 'image'].map((type) => (
        <Button key={type} variant="ghost" icon={TYPE_ICONS[type]} onClick={() => insert(index, type)} disabled={full}>
          {compact ? `+ ${TYPE_LABELS[type]}` : `إضافة ${TYPE_LABELS[type]}`}
        </Button>
      ))}
    </div>
  );

  return (
    <div className="adm-blocks">
      {blocks.length === 0 ? <p className="adm-muted">ابدأ بإضافة فقرة أو عنوان فرعي أو صورة.</p> : null}
      {blocks.map((block, index) => {
        const error = errors?.[`content.${index}`] || errors?.[`content.${index}.text`] || errors?.[`content.${index}.runs`];
        return (
          <section key={block._key} className="adm-block" aria-label={`${TYPE_LABELS[block.type]} ${index + 1}`}>
            <header className="adm-block__head">
              <span className="adm-block__type">
                <Icon name={TYPE_ICONS[block.type]} size={18} />
                {TYPE_LABELS[block.type]}
              </span>
              {readOnly ? null : (
                <span className="adm-row">
                  <IconButton icon="arrow_upward" label="تحريك لأعلى" onClick={() => move(index, -1)} disabled={index === 0} />
                  <IconButton icon="arrow_downward" label="تحريك لأسفل" onClick={() => move(index, 1)} disabled={index === blocks.length - 1} />
                  <IconButton icon="delete" label={`حذف ${TYPE_LABELS[block.type]}`} variant="danger" onClick={() => remove(index)} />
                </span>
              )}
            </header>

            {block.type === 'heading' ? (
              <TextInput
                label="نص العنوان الفرعي"
                value={block.text}
                maxLength={LIMITS.heading}
                onChange={(event) => update(index, { text: event.target.value })}
                error={error}
                className="adm-input adm-block__heading"
                readOnly={readOnly}
              />
            ) : null}
            {block.type === 'paragraph' ? (
              <RichParagraph label={`فقرة ${index + 1}`} value={block.runs} onChange={(runs) => update(index, { runs })} error={error} linkTargets={linkTargets} readOnly={readOnly} />
            ) : null}
            {block.type === 'image' ? (
              <div className="adm-stack adm-stack--sm">
                <ArticleImagePicker label="صورة داخل المقال" value={block.image} onChange={(image) => update(index, { image })} error={error} removable={false} />
                <div className="adm-form__grid">
                  <TextInput
                    label="النص البديل (Alt)"
                    hint="وصف قصير للصورة لمحركات البحث وقارئات الشاشة."
                    value={block.alt}
                    maxLength={LIMITS.alt}
                    onChange={(event) => update(index, { alt: event.target.value })}
                  />
                  <TextInput label="تعليق تحت الصورة (اختياري)" value={block.caption} maxLength={LIMITS.caption} onChange={(event) => update(index, { caption: event.target.value })} />
                </div>
              </div>
            ) : null}

            {readOnly ? null : adders(index + 1, true)}
          </section>
        );
      })}
      {readOnly || blocks.length ? null : adders(0, false)}
      {full ? <p className="adm-muted">وصل المقال إلى الحد الأقصى ({LIMITS.blocks}) من العناصر.</p> : null}
    </div>
  );
}
