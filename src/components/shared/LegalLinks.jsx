import { NavLink } from 'react-router-dom';

import { LEGAL_DOCUMENTS } from '../../content/legal/index.js';
import { useLegalLinkProps } from '../../routes/legalNavigation.js';

/**
 * Links to the Terms of Use and the Privacy Policy (site footers). Always in-app navigation, never
 * a new tab. `presentation="modal"` (Register only) opens the document over the current page so a
 * form in progress is kept; otherwise the document opens as a normal page. The current document
 * is marked as selected (aria-current).
 *
 * @param {{ presentation?: 'page' | 'modal', replace?: boolean, className?: string }} props
 */
export function LegalLinks({ presentation = 'page', replace = false, className = '' }) {
  const linkProps = useLegalLinkProps();
  return (
    <nav className={`legal-links ${className}`.trim()} aria-label="المستندات القانونية">
      {['privacy', 'terms'].map((id, index) => (
        <span key={id} className="legal-links__item">
          {index > 0 && (
            <span className="legal-links__dot" aria-hidden="true">
              ·
            </span>
          )}
          <NavLink {...linkProps(id, { presentation, replace })} className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
            {LEGAL_DOCUMENTS[id].title}
          </NavLink>
        </span>
      ))}
    </nav>
  );
}
