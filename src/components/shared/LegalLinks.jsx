import { NavLink } from 'react-router-dom';

import { useLegalInfo } from '../../features/content-pages/content-pages-store.js';
import { useLegalLinkProps } from '../../routes/legalNavigation.js';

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
