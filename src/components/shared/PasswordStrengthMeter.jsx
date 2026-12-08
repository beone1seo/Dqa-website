import { Icon } from '../../design-system/Icon.jsx';
import { PASSWORD_RULES, passwordStrength } from '../../utils/validation.js';

const LEVELS = [
  { id: 'weak', label: 'ضعيفة' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'strong', label: 'قوية' },
];
const FILLED = { empty: 0, weak: 1, medium: 2, strong: 3 };

/** Password strength card (design reference 5). */
export function PasswordStrengthMeter({ password }) {
  const strength = passwordStrength(password);
  return (
    <div className="strength" aria-live="polite">
      <div className="strength__header">
        <span className="strength__title">قوة كلمة المرور</span>
        <span className="strength__levels">
          {LEVELS.map((level) => (
            <span key={level.id} className={level.id === strength ? 'is-active' : undefined}>
              {level.label}
            </span>
          ))}
        </span>
      </div>
      <div className="strength__bars">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < FILLED[strength] ? 'is-on' : undefined} />
        ))}
      </div>
      <ul className="strength__rules">
        {PASSWORD_RULES.map((rule) => {
          const met = !!password && rule.test(password);
          return (
            <li key={rule.id} className={met ? 'is-met' : undefined}>
              <Icon name={met ? 'check_circle' : 'radio_button_unchecked'} size={16} />
              <span>{rule.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
