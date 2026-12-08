import { Icon } from '../../design-system/Icon.jsx';
import { NotificationPrompt } from './components/NotificationPrompt.jsx';
import { NotificationSettings } from './components/NotificationSettings.jsx';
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

/**
 * Public Home page: the website's landing page at "/" for every visitor (signed out, guest or
 * signed in). Design references: dqa_web_home_page.html (desktop) and dqa_web_home_mobile.html
 * (below 640px). Guests and signed-in users also get the browser-notification controls.
 */
export default function HomePage() {
  const home = useHome();

  return (
    <div className="home-page" dir="rtl" lang="ar">
      <a className="skip-link" href={`#${SECTION_IDS.top}`}>
        تخطي إلى المحتوى
      </a>
      <HomeHeader home={home} />

      <main id={SECTION_IDS.top} tabIndex={-1} className="home-main">
        <HeroSection goToSection={home.goToSection} />
        {home.inApp && (
          <div className="home-container home-account">
            <NotificationPrompt />
            <NotificationSettings />
          </div>
        )}
        <ServicesSection onPending={home.showComingSoon} />
        <HealthCheckSection onPending={home.showComingSoon} />
        <WhySection goToSection={home.goToSection} />
        <StepsSection goToSection={home.goToSection} />
        <AboutSection onPending={home.showComingSoon} />
        <PricingSection onPending={home.showComingSoon} />
        <ContactSection onPending={home.showComingSoon} />
      </main>

      <HomeFooter home={home} />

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
