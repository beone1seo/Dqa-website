import { Icon } from '../../design-system/Icon.jsx';
import { assetUrl } from '../catalog/catalog-utils.js';

/**
 * Blocks of a managed content section (من نحن, سياسة الخصوصية, الشروط والأحكام), the same model the
 * mobile app renders. Every value is plain text from the Dashboard, rendered as text (never HTML),
 * so content can only change the words, not the design. Unknown block types are skipped.
 *
 * `variant="legal"` keeps the legal cards' original classes (paragraphs and bullet / check lists of
 * the approved design); other variants use the shared content classes (styles/content-pages.css).
 */

/** Paragraph text: blank lines separate paragraphs, single line breaks are kept (pre-line). */
const paragraphs = (text) =>
  String(text ?? '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

function List({ block, variant }) {
  const items = (block.items ?? []).filter(Boolean);
  if (!items.length) return null;
  if (block.style === 'number') {
    return (
      <ol className="cp-list cp-list--number">
        {items.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ol>
    );
  }
  const check = block.style === 'check';
  if (variant === 'legal') {
    return (
      <ul className={`legal-card__list legal-card__list--${check ? 'check' : 'circle'}`}>
        {items.map((item, index) => (
          <li key={`${index}-${item}`}>
            {check ? <Icon name="check_circle" size={18} className="legal-card__marker" /> : <span className="legal-card__dot" aria-hidden="true" />}
            <span>{item}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className={`cp-list cp-list--${check ? 'check' : 'bullet'}`}>
      {items.map((item, index) => (
        <li key={`${index}-${item}`}>
          {check ? <Icon name="check_circle" size={18} className="cp-list__check" /> : <span className="cp-list__dot" aria-hidden="true" />}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Block({ block, variant, paragraphClass }) {
  switch (block.type) {
    case 'paragraph':
      return paragraphs(block.text).map((text, index) => (
        <p key={index} className={paragraphClass ?? (variant === 'legal' ? 'legal-card__body' : 'cp-paragraph')}>
          {text}
        </p>
      ));
    case 'heading':
      return block.text ? <h3 className="cp-subheading">{block.text}</h3> : null;
    case 'list':
      return <List block={block} variant={variant} />;
    case 'image':
      return block.url ? (
        <figure className="cp-figure">
          <img src={assetUrl(block.url)} alt={block.alt || block.caption || 'صورة توضيحية من محتوى الصفحة'} loading="lazy" decoding="async" />
          {block.caption ? <figcaption>{block.caption}</figcaption> : null}
        </figure>
      ) : null;
    case 'note':
      return block.text ? (
        <p className="cp-note">
          <Icon name="info" size={18} className="cp-note__icon" />
          <span>{block.text}</span>
        </p>
      ) : null;
    default:
      return null;
  }
}

/**
 * @param {{ blocks?: Array<object>, variant?: 'legal' | 'content', paragraphClass?: (index: number) => string }} props
 * `paragraphClass(index)` styles the n-th paragraph block (e.g. a darker first paragraph).
 */
export function ContentBlocks({ blocks = [], variant = 'content', paragraphClass }) {
  let paragraphIndex = -1;
  return blocks.map((block) => {
    if (block.type === 'paragraph') paragraphIndex += 1;
    const className = block.type === 'paragraph' && paragraphClass ? paragraphClass(paragraphIndex) : undefined;
    return <Block key={block.id} block={block} variant={variant} paragraphClass={className} />;
  });
}

/** Loading / error state of a content page (no fallback text: a retry when it cannot be loaded). */
export function ContentPageStatus({ resource, label }) {
  if (resource.loading) {
    return (
      <div className="cp-status" role="status" aria-live="polite">
        <span className="dqa-spinner" aria-hidden="true" />
        <span>{`جارٍ تحميل ${label}…`}</span>
      </div>
    );
  }
  return (
    <div className="cp-status cp-status--error" role="alert">
      <Icon name="error" size={28} />
      <p>{`تعذر تحميل ${label} الآن. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.`}</p>
      <button type="button" className="site-button site-button--soft" onClick={resource.retry}>
        <Icon name="refresh" size={18} />
        <span>إعادة المحاولة</span>
      </button>
    </div>
  );
}
