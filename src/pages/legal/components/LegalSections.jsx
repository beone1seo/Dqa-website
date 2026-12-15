import { Icon } from '../../../design-system/Icon.jsx';
import { ContentBlocks } from '../../../features/content-pages/ContentBlocks.jsx';
import { sectionId } from '../legalPageContent.js';

const pad = (n) => String(n).padStart(2, '0');

function Section({ documentId, section, number, numberBadge, active, onSelect }) {
  const id = sectionId(documentId, number);
  return (
    <section
      id={id}
      className={`legal-card${section.highlight ? ' legal-card--highlight' : ''}${active ? ' is-active' : ''}`}
      aria-labelledby={`${id}-title`}
      aria-current={active ? 'location' : undefined}
      onClick={() => {
        // Clicking a section selects it (not when the click ends a text selection).
        if (onSelect && !window.getSelection()?.toString()) onSelect(id, { focus: false });
      }}>
      <h2 id={`${id}-title`} className="legal-card__title" tabIndex={-1}>
        {numberBadge && (
          <span className="legal-card__badge" aria-hidden="true">
            {pad(number)}
          </span>
        )}
        {section.highlight && <Icon name="info" size={18} className="legal-card__info" />}
        <span>
          <span className="legal-card__number">{number}.</span> {section.title}
        </span>
      </h2>
      <ContentBlocks blocks={section.blocks} variant="legal" />
    </section>
  );
}

export function LegalSections({ documentId, sections, numberBadges = false, activeId, onSelect }) {
  return (
    <div className="legal-sections">
      {sections.map((section, index) => (
        <Section
          key={section.id}
          documentId={documentId}
          section={section}
          number={index + 1}
          numberBadge={numberBadges}
          active={sectionId(documentId, index + 1) === activeId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
