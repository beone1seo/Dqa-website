import { Link } from 'react-router-dom';

import { ROUTES } from '../../../routes/routeConfig.js';
import { FOOTER, NAV_ITEMS, SECTION_IDS, SERVICES } from '../homeContent.js';
import { HomeLogo } from './HomeBits.jsx';

/** Navy footer: brand, quick links, main services, contact and legal pages. */
export function HomeFooter({ home }) {
  const { goToSection, signedIn } = home;
  const sectionLink = (id, label) => (
    <a key={label} href={`#${id}`} onClick={goToSection(id)}>
      {label}
    </a>
  );

  return (
    <footer className="home-footer">
      <div className="home-container home-footer__grid">
        <div className="home-footer__brand">
          <HomeLogo tone="light" size={32} />
          <p>{FOOTER.about}</p>
        </div>
        <nav className="home-footer__col" aria-labelledby="home-footer-quick">
          <h3 id="home-footer-quick">{FOOTER.quickLinks}</h3>
          {NAV_ITEMS.filter((item) => item.id !== SECTION_IDS.top && item.id !== SECTION_IDS.contact).map((item) => sectionLink(item.id, item.label))}
        </nav>
        <nav className="home-footer__col home-hide-narrow" aria-labelledby="home-footer-services">
          <h3 id="home-footer-services">{FOOTER.services}</h3>
          {SERVICES.items.slice(0, 4).map((service) => sectionLink(SECTION_IDS.services, service.title))}
        </nav>
        <nav className="home-footer__col" aria-labelledby="home-footer-contact">
          <h3 id="home-footer-contact">{FOOTER.contact}</h3>
          {sectionLink(SECTION_IDS.contact, 'تواصل معنا')}
          {sectionLink(SECTION_IDS.contact, 'احجز استشارتك')}
          <Link to={ROUTES.privacy}>سياسة الخصوصية</Link>
          <Link to={ROUTES.terms}>الشروط والأحكام</Link>
        </nav>
      </div>
      <div className="home-footer__bottom">
        <div className="home-container home-footer__bottom-bar">
          <p>© {new Date().getFullYear()} {FOOTER.rights}</p>
          {!signedIn && (
            <Link to={ROUTES.login} className="home-footer__login">
              {FOOTER.login}
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
