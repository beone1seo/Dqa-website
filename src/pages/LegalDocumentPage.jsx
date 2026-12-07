import { Link } from 'react-router-dom';

import { Icon } from '../design-system/Icon.jsx';
import { BrandLockup } from '../features/auth/components/AuthLayout.jsx';
import { LegalLinks } from '../features/legal/components/LegalLinks.jsx';
import { LEGAL_DOCUMENTS, LEGAL_PATHS } from '../features/legal/legal.js';

const DOCUMENT_ICONS = { terms: 'description', privacy: 'verified_user' };
const LIST_MARKERS = { circle: 'radio_button_unchecked', check: 'check_circle' };

function Section({ section, number }) {
  const headingId = `legal-section-${number}`;
  return (
    <section className={`legal-section${section.highlight ? ' legal-section--highlight' : ''}`} aria-labelledby={headingId}>
      <h2 id={headingId} className="legal-section__title">
        <span className="legal-section__number">{number}.</span> {section.title}
      </h2>
      {section.body && <p className="legal-section__body">{section.body}</p>}
      {section.items && (
        <ul className="legal-section__list">
          {section.items.map((item) => (
            <li key={item}>
              <Icon name={LIST_MARKERS[section.marker]} size={18} className="legal-section__marker" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Terms of Use / Privacy Policy page. Same text as the mobile app (shared legal-documents.json),
 * laid out as a website document: brand header, document heading, numbered sections in a readable
 * column, the site footer. Public: works for guests, signed-in users and direct visits.
 *
 * @param {{ documentId: 'terms' | 'privacy' }} props
 */
export default function LegalDocumentPage({ documentId }) {
  const doc = LEGAL_DOCUMENTS[documentId];
  const otherId = documentId === 'terms' ? 'privacy' : 'terms';

  return (
    <div className="legal-page" dir="rtl" lang="ar">
      <title>{`${doc.title} | دقة للحلول المالية والمراجعة`}</title>
      <header className="legal-page__header">
        <div className="legal-page__bar">
          <Link to="/" className="legal-page__brand" aria-label="الصفحة الرئيسية">
            <BrandLockup />
          </Link>
          <Link className="auth-back-link" to={LEGAL_PATHS[otherId]}>
            <span>{LEGAL_DOCUMENTS[otherId].title}</span>
            <Icon name="arrow_back" size={16} />
          </Link>
        </div>
      </header>

      <main className="legal-page__main">
        <article className="legal-document" aria-labelledby="legal-document-title">
          <header className="legal-document__hero">
            <span className="legal-document__icon" aria-hidden="true">
              <Icon name={DOCUMENT_ICONS[documentId]} size={26} />
            </span>
            <div>
              <h1 id="legal-document-title" className="legal-document__title">
                {doc.title}
              </h1>
              <p className="legal-document__updated">آخر تحديث: {doc.lastUpdated}</p>
            </div>
          </header>

          <div className="legal-document__sections">
            {doc.sections.map((section, index) => (
              <Section key={section.title} section={section} number={index + 1} />
            ))}
          </div>
        </article>
      </main>

      <footer className="legal-page__footer">
        <span>© {new Date().getFullYear()} مكتب دقة للحلول المالية والمراجعة</span>
        <LegalLinks />
      </footer>
    </div>
  );
}
