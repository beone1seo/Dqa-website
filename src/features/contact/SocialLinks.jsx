import { useContactInfo } from './contact-store.js';
import { SOCIAL_ICONS } from './social-icons.js';

export function SocialIcon({ name, size = 20 }) {
  const icon = SOCIAL_ICONS[name] ?? SOCIAL_ICONS.website;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      {icon.stroke?.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {icon.fill?.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}

/** Social icons of the footers: the visible links of the Dashboard, in its order (nothing when there are none). */
export function SocialLinks() {
  const links = useContactInfo().data?.socialLinks ?? [];
  if (!links.length) return null;
  return (
    <ul className="social-links" aria-label="حسابات دقة على السوشيال ميديا">
      {links.map((link) => (
        <li key={link.id}>
          <a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (يفتح في نافذة جديدة)`} title={link.label}>
            <SocialIcon name={link.icon} />
          </a>
        </li>
      ))}
    </ul>
  );
}
