import { Icon } from '../../../design-system/Icon.jsx';
import markNavy from '../../../assets/brand/dqa-symbol-primary.png';
import markWhite from '../../../assets/brand/dqa-symbol-white-orange.png';

/** Text with the desktop wording and the mobile reference's shorter wording (swapped by CSS). */
export function Copy({ long, short }) {
  if (!short || short === long) return long;
  return (
    <>
      <span className="home-only-wide">{long}</span>
      <span className="home-only-narrow">{short}</span>
    </>
  );
}

/** Official DQA symbol + "DQA" wordmark. `tone="light"` is for the navy footer. */
export function HomeLogo({ tone = 'dark', size = 36 }) {
  return (
    <span className={`home-logo home-logo--${tone}`} dir="ltr">
      <img src={tone === 'light' ? markWhite : markNavy} alt="رمز دقة" width={size} height={size} />
      <span className="home-logo__word">DQA</span>
    </span>
  );
}

/** Section title + intro, with an optional "show all" style action on the end side. */
export function SectionHeading({ title, text, action }) {
  return (
    <div className="home-heading">
      <div className="home-heading__copy">
        <h2 className="home-heading__title">{title}</h2>
        {text ? <p className="home-heading__text">{text}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Rounded square icon on an orange or navy tint. */
export function IconTile({ icon, tone = 'orange', variant = 'tint' }) {
  return (
    <span className={`home-icon-tile home-icon-tile--${tone} home-icon-tile--${variant}`} aria-hidden="true">
      <Icon name={icon} size={22} />
    </span>
  );
}

/** Trailing arrow of the reference's links and buttons (points to the reading end in RTL). */
export function ArrowIcon({ size = 20 }) {
  return <Icon name="arrow_back" size={size} className="home-arrow" />;
}
