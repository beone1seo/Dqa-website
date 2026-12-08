import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../design-system/Icon.jsx';
import { useWebNotifications } from '../../../context/notifications/notifications-context.js';

/**
 * In-app explanation shown before the browser's own permission prompt. The native prompt only
 * opens when the user clicks "Enable".
 */
export function NotificationPrompt() {
  const { shouldPrompt, busy, enable, dismiss } = useWebNotifications();
  if (!shouldPrompt) return null;

  return (
    <section className="push-prompt" role="dialog" aria-labelledby="push-prompt-title" aria-describedby="push-prompt-text">
      <span className="push-prompt__icon" aria-hidden="true">
        <Icon name="notifications_active" />
      </span>
      <div className="push-prompt__body">
        <h2 id="push-prompt-title" className="push-prompt__title">فعّل إشعارات المتصفح</h2>
        <p id="push-prompt-text" className="push-prompt__text">
          نرسل لك تنبيهات مهمة عن حسابك وخدمات دقة حتى عندما تكون الصفحة مغلقة. يمكنك إيقافها في أي وقت.
        </p>
        <div className="push-prompt__actions">
          <Button label={busy ? 'جارٍ التفعيل...' : 'تفعيل الإشعارات'} onClick={() => void enable()} disabled={busy} />
          <Button variant="secondary" label="ليس الآن" onClick={dismiss} disabled={busy} />
        </div>
      </div>
    </section>
  );
}
