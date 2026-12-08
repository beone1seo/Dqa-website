import { Icon } from '../../../design-system/Icon.jsx';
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
      {section.body && <p className="legal-card__body">{section.body}</p>}
      {section.items && (
        <ul className={`legal-card__list legal-card__list--${section.marker ?? 'circle'}`}>
          {section.items.map((item) => (
            <li key={item}>
              {section.marker === 'check' ? (
                <Icon name="check_circle" size={18} className="legal-card__marker" />
              ) : (
                <span className="legal-card__dot" aria-hidden="true" />
              )}
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * The numbered sections of a legal document, shared by the full page and the Register modal so
 * the legal text is rendered from one place.
 *
 * The section being read / selected (`activeId`) is the only one drawn with the orange active
 * style; every other section, including the one flagged `highlight` in the content, keeps the
 * normal style.
 *
 * @param {{ documentId: 'terms' | 'privacy', sections: Array<object>, numberBadges?: boolean, activeId?: string, onSelect?: (id: string, options?: object) => void }} props
 */
export function LegalSections({ documentId, sections, numberBadges = false, activeId, onSelect }) {
  return (
    <div className="legal-sections">
      {sections.map((section, index) => (
        <Section
          key={section.title}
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
