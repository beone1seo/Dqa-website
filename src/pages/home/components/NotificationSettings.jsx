import { useWebNotifications } from '../../../context/notifications/notifications-context.js';

const STATUS_TEXT = {
  unsupported: 'متصفحك لا يدعم إشعارات الويب.',
  insecure: 'تتطلب إشعارات المتصفح اتصالاً آمناً (HTTPS).',
  denied: 'الإشعارات محظورة لهذا الموقع. اسمح بها من إعدادات الموقع في المتصفح ثم أعد المحاولة.',
};

/** Preference control: turn browser push notifications on or off at any time. */
export function NotificationSettings() {
  const { support, permission, enabled, busy, notice, enable, disable } = useWebNotifications();
  const blocked = support !== 'supported' ? STATUS_TEXT[support] : permission === 'denied' ? STATUS_TEXT.denied : null;

  return (
    <section className="push-settings" aria-labelledby="push-settings-title">
      <div className="push-settings__row">
        <div>
          <h2 id="push-settings-title" className="push-settings__title">إشعارات المتصفح</h2>
          <p className="push-settings__hint">{blocked ?? (enabled ? 'مفعّلة على هذا المتصفح.' : 'غير مفعّلة على هذا المتصفح.')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="push-settings-title"
          className="push-switch"
          disabled={Boolean(blocked) || busy}
          onClick={() => void (enabled ? disable() : enable())}>
          <span className="push-switch__thumb" />
        </button>
      </div>
      {notice ? (
        <p className={`push-settings__notice push-settings__notice--${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
          {notice.text}
        </p>
      ) : null}
    </section>
  );
}
