/** Display helpers shared by the bell dropdown and the notifications page. */

const TYPE_ICONS = {
  account_created: 'celebration',
  new_login: 'login',
  password_changed: 'key',
  password_reset: 'lock_reset',
  campaign: 'campaign',
};

export const iconOf = (notification) => TYPE_ICONS[notification.type] ?? (notification.category === 'security' ? 'shield' : 'notifications');

const plural = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);

/** "منذ 5 دقائق", "منذ ساعة", "أمس", "منذ 3 أيام", then the date. */
export function relativeTime(iso, now = Date.now()) {
  const date = new Date(iso);
  const seconds = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (seconds < 60) return 'الآن';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `منذ ${plural(minutes, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `منذ ${plural(hours, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')}`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'أمس';
  if (days < 7) return `منذ ${plural(days, 'يوم', 'يومين', 'أيام', 'يوماً')}`;
  return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

/** Full date and time for the <time> tooltip. */
export const fullTime = (iso) => new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeStyle: 'short' }).format(new Date(iso));

export const badgeText = (count) => (count > 99 ? '99+' : String(count));
