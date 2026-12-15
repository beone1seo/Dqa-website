import { Icon } from '../../../design-system/Icon.jsx';
import { sectionId } from '../legalPageContent.js';

export function LegalToc({ documentId, sections, heading, withArrows, active, onSelect }) {
  const ids = sections.map((_, index) => sectionId(documentId, index + 1));

  const goTo = (event, id) => {
    event.preventDefault();
    onSelect(id);
  };

  return (
    <nav className="legal-toc legal-panel" aria-labelledby={`${documentId}-toc-title`}>
      <h2 id={`${documentId}-toc-title`} className="legal-toc__heading">
        <Icon name="format_list_bulleted" size={20} className="legal-toc__heading-icon" />
        {heading}
      </h2>
      <ol className="legal-toc__list">
        {sections.map((section, index) => {
          const id = ids[index];
          const current = id === active;
          return (
            <li key={id}>
              <a title={`الانتقال إلى البند ${index + 1}: ${section.title}`} href={`#${id}`} className={`legal-toc__link${current ? ' is-active' : ''}`} aria-current={current ? 'location' : undefined} onClick={(event) => goTo(event, id)}>
                <span>
                  {index + 1}. {section.title}
                </span>
                {withArrows && <Icon name="arrow_forward" size={16} className="legal-toc__arrow" />}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
