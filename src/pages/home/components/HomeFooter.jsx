import { Link } from 'react-router-dom';

import { contactPath, ROUTES } from '../../../routes/routeConfig.js';
import { useServiceTree } from '../../../features/catalog/catalog-store.js';
import { servicePath } from '../../../features/catalog/catalog-utils.js';
import { SocialLinks } from '../../../features/contact/SocialLinks.jsx';
import { useLegalInfo, usePageHref, usePagesList } from '../../../features/content-pages/content-pages-store.js';
import { FOOTER, NAV_ITEMS, SECTION_IDS } from '../homeContent.js';
import { HomeLogo } from './HomeBits.jsx';

/** Navy footer: brand, quick links, main services, contact and legal pages. */
export function HomeFooter({ home }) {
  const { goToSection, signedIn } = home;
  const { data: services } = useServiceTree();
  const pageHref = usePageHref();
  const { data: legal } = useLegalInfo();
  // Pages added in the Dashboard and marked "show in menus".
  const menuPages = (usePagesList().data ?? []).filter((page) => page.showInMenu && !page.system);
  const legalDocs = ['privacy', 'terms'].map((key) => legal?.documents?.find((doc) => doc.key === key)).filter(Boolean);
  const sectionLink = (id, label) => (
    <a title={`الانتقال إلى قسم ${label} في الصفحة الرئيسية`} key={label} href={`#${id}`} onClick={goToSection(id)}>
      {label}
    </a>
  );

  return (
    <footer className="home-footer">
      <div className="home-container home-footer__grid">
        <div className="home-footer__brand">
          <HomeLogo tone="light" size={32} />
          <p>{FOOTER.about}</p>
          <SocialLinks />
        </div>
        <nav className="home-footer__col" aria-labelledby="home-footer-quick">
          <h3 id="home-footer-quick">{FOOTER.quickLinks}</h3>
          {NAV_ITEMS.filter((item) => item.id !== SECTION_IDS.top && item.id !== SECTION_IDS.contact).map((item) =>
            item.route || item.pageKey ? (
              <Link title={`صفحة ${item.label}`} key={item.label} to={item.route ?? pageHref(item.pageKey)}>
                {item.label}
              </Link>
            ) : (
              sectionLink(item.id, item.label)
            ),
          )}
          {menuPages.map((page) => (
            <Link title={`صفحة ${page.title}`} key={page.key} to={page.path}>
              {page.title}
            </Link>
          ))}
        </nav>
        <nav className="home-footer__col home-hide-narrow" aria-labelledby="home-footer-services">
          <h3 id="home-footer-services">{FOOTER.services}</h3>
          {(services ?? []).slice(0, 4).map((service) => (
            <Link title={`خدمة ${service.title} من دقة`} key={service.slug} to={servicePath([service.slug])}>
              {service.title}
            </Link>
          ))}
          <Link title="دليل كل خدمات دقة" to={ROUTES.services}>جميع الخدمات</Link>
        </nav>
        <nav className="home-footer__col" aria-labelledby="home-footer-contact">
          <h3 id="home-footer-contact">{FOOTER.contact}</h3>
          <Link title="أرقام وعناوين التواصل مع مكتب دقة" to={ROUTES.contact}>تواصل معنا</Link>
          <Link title="طلب موعد استشارة مع مكتب دقة" to={contactPath({ topic: 'consultation' })}>احجز استشارتك</Link>
          {legalDocs.map((doc) => (
            <Link title={`قراءة ${doc.title}`} key={doc.key} to={doc.path}>
              {doc.title}
            </Link>
          ))}
        </nav>
      </div>
      <div className="home-footer__bottom">
        <div className="home-container home-footer__bottom-bar">
          <p>© {new Date().getFullYear()} {FOOTER.rights}</p>
          {!signedIn && (
            <Link title="الدخول إلى حسابك في دقة" to={ROUTES.login} className="home-footer__login">
              {FOOTER.login}
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
