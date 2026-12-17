import { Icon } from '../../design-system/Icon.jsx';
import { PageSeoContent } from '../../features/seo/SeoManager.jsx';
import { SitePageSections } from '../../features/content-pages/SitePageParts.jsx';
import { useSitePage } from '../../features/content-pages/site-pages-store.js';
import { NotificationPrompt } from './components/NotificationPrompt.jsx';
import { HomeFooter } from './components/HomeFooter.jsx';
import { HomeHeader } from './components/HomeHeader.jsx';
import {
  AboutSection,
  ContactSection,
  HealthCheckSection,
  HeroSection,
  PricingSection,
  ServicesSection,
  StepsSection,
  WhySection,
} from './components/HomeSections.jsx';
import { SECTION_IDS } from './homeContent.js';
import { useHome } from './useHome.js';

export default function HomePage() {
  const home = useHome();
  // Extra sections added to the Home page in "إدارة الصفحات".
  const managed = useSitePage('home').data;

  return (
    <div className="home-page" dir="rtl" lang="ar">
      <a title="الانتقال مباشرة إلى محتوى الصفحة الرئيسية" className="skip-link" href={`#${SECTION_IDS.top}`}>
        تخطي إلى المحتوى
      </a>
      <HomeHeader home={home} />

      <main id={SECTION_IDS.top} tabIndex={-1} className="home-main">
        <HeroSection goToSection={home.goToSection} />
        {home.inApp && (
          <div className="home-container home-account">
            <NotificationPrompt />
          </div>
        )}
        <ServicesSection />
        <HealthCheckSection />
        <WhySection goToSection={home.goToSection} />
        <StepsSection />
        <AboutSection />
        <PricingSection />
        <SitePageSections page={managed} className="home-container sp-sections--home" />
        <ContactSection />
        <PageSeoContent className="seo-content--home" />
      </main>

      <HomeFooter home={home} />
      {home.logoutDialog}

      <div className="home-toast" role="status" aria-live="polite">
        {home.notice ? (
          <span className={`home-toast__body${home.notice.tone === 'success' ? ' home-toast__body--success' : ''}`}>
            {home.notice.tone === 'success' && <Icon name="check_circle" size={20} className="home-toast__icon" />}
            {home.notice.text}
          </span>
        ) : null}
      </div>
    </div>
  );
}
