import { useWebNotifications } from '../../context/notifications/notifications-context.js';

const BLOCKED_TEXT = {
  unsupported: 'متصفحك لا يدعم إشعارات الويب. ستظل الإشعارات تظهر داخل الموقع.',
  insecure: 'إشعارات المتصفح تتطلب اتصالاً آمناً (HTTPS). ستظل الإشعارات تظهر داخل الموقع.',
  denied:
    'الإشعارات محظورة لهذا الموقع في المتصفح. لتفعيلها: اضغط على أيقونة القفل بجوار عنوان الموقع، ثم اسمح بالإشعارات من "إعدادات الموقع"، وبعدها اضغط تفعيل الإشعارات.',
};

/**
 * Browser push setting of the bell dropdown and the notifications page: the current state, and a
 * switch labelled with its action ("تفعيل الإشعارات" / "غلق الإشعارات"). The browser permission
 * is only requested from this click. Push being off never affects the in-app inbox.
 */
export function PushToggle({ id }) {
  const { support, permission, enabled, accountOff, preferenceLoading, busy, notice, enable, disable } = useWebNotifications();
  const unsupported = support !== 'supported' ? BLOCKED_TEXT[support] : null;
  const denied = !unsupported && permission === 'denied';
  const action = enabled ? 'غلق الإشعارات' : 'تفعيل الإشعارات';

  let hint;
  if (unsupported) hint = unsupported;
  else if (denied) hint = BLOCKED_TEXT.denied;
  else if (enabled) hint = 'هتوصلك تنبيهات حسابك على هذا المتصفح حتى لو الموقع مقفول.';
  else if (accountOff) hint = 'إشعارات الجهاز متوقفة لحسابك (على الموقع والتطبيق). الإشعارات هتفضل تظهر هنا.';
  else hint = 'فعّلها عشان توصلك تنبيهات حسابك على هذا المتصفح.';

  return (
    <div className="ntf-push" aria-busy={busy || preferenceLoading}>
      <div className="ntf-push__row">
        <div className="ntf-push__label">
          <span id={`${id}-label`} className="ntf-push__title">
            إشعارات المتصفح
          </span>
          {/* <span className={`ntf-push__state${enabled ? ' is-on' : ''}`}>{enabled ? 'مفعّلة' : 'متوقفة'}</span> */}
        </div>
        <span className="ntf-push__control">
          <span className="ntf-push__action" aria-hidden="true">
            {busy ? 'جارٍ الحفظ...' : action}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label={action}
            aria-describedby={`${id}-hint`}
            className="push-switch"
            disabled={Boolean(unsupported) || denied || busy || preferenceLoading}
            onClick={() => void (enabled ? disable() : enable())}>
            <span className="push-switch__thumb" />
          </button>
        </span>
      </div>
      <p id={`${id}-hint`} className={`ntf-push__hint${denied ? ' is-warning' : ''}`}>
        {hint}
      </p>
      {notice && (
        <p className={`ntf-push__notice is-${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
          {notice.text}
        </p>
      )}
    </div>
  );
}
