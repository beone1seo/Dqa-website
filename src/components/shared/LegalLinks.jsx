import { NavLink } from 'react-router-dom';

import { useLegalInfo } from '../../features/content-pages/content-pages-store.js';
import { useLegalLinkProps } from '../../routes/legalNavigation.js';

/**
 * Links to the Terms of Use and the Privacy Policy (site footers). Always in-app navigation, never
 * a new tab. `presentation="modal"` (Register only) opens the document over the current page so a
 * form in progress is kept; otherwise the document opens as a normal page. The current document
 * is marked as selected (aria-current). Labels and addresses are the published documents' titles
 * and slugs (GET /api/pages/legal/versions), managed in the Dashboard; nothing is shown until they
 * are known.
 *
 * @param {{ presentation?: 'page' | 'modal', replace?: boolean, className?: string }} props
 */
export function LegalLinks({ presentation = 'page', replace = false, className = '' }) {
  const linkProps = useLegalLinkProps();
  const { data } = useLegalInfo();
  const documents = ['privacy', 'terms'].map((id) => data?.documents?.find((doc) => doc.key === id)).filter(Boolean);
  if (documents.length === 0) return null;
  return (
    <nav className={`legal-links ${className}`.trim()} aria-label="المستندات القانونية">
      {documents.map((doc, index) => (
        <span key={doc.key} className="legal-links__item">
          {index > 0 && (
            <span className="legal-links__dot" aria-hidden="true">
              ·
            </span>
          )}
          <NavLink title={`قراءة ${doc.title} الخاصة بموقع دقة`} {...linkProps(doc.key, { presentation, replace })} className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
            {doc.title}
          </NavLink>
        </span>
      ))}
    </nav>
  );
}
