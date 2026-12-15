import { useMemo } from 'react';

import { usePagesList } from '../../../features/content-pages/content-pages-store.js';

/** Labels and destination helpers of "إدارة الإشعارات". */

export const PLATFORM_OPTIONS = [
  { value: 'both', label: 'الموقع والتطبيق', icon: 'devices' },
  { value: 'mobile', label: 'التطبيق فقط', icon: 'smartphone' },
  { value: 'web', label: 'الموقع فقط', icon: 'computer' },
];

export const platformLabel = (value) => PLATFORM_OPTIONS.find((o) => o.value === value)?.label ?? value;

export const STATUS = {
  draft: { label: 'مسودة', tone: 'muted', icon: 'edit_note' },
  queued: { label: 'في انتظار الإرسال', tone: 'navy', icon: 'schedule' },
  sending: { label: 'جارٍ الإرسال', tone: 'orange', icon: 'send' },
  sent: { label: 'اكتمل الإرسال', tone: 'success', icon: 'check_circle' },
  failed: { label: 'متوقف (خطأ)', tone: 'danger', icon: 'error' },
};

export const DESTINATION_OPTIONS = [
  { value: '', label: 'بدون (يفتح الإشعار في صندوق الإشعارات)' },
  { value: 'home', label: 'الصفحة الرئيسية' },
  { value: 'services', label: 'جميع الخدمات' },
  { value: 'service', label: 'خدمة محددة' },
  { value: 'page', label: 'صفحة محتوى' },
  { value: 'health-check', label: 'الفحص السريع' },
  { value: 'terms', label: 'الشروط والأحكام' },
  { value: 'privacy', label: 'سياسة الخصوصية' },
  { value: 'link', label: 'رابط خارجي (https)' },
];

export const EMPTY_DESTINATION = { screen: '', serviceId: '', path: '', pageKey: '', url: '' };

/**
 * Form value -> API value (null = none). A service is sent by its stable id (its address is
 * resolved when the notification is sent and opened, so a later slug change never breaks it); the
 * slug path is sent only for an older campaign whose service could not be matched.
 */
export function toApiDestination(value) {
  if (!value?.screen) return null;
  if (value.screen === 'service') return value.serviceId ? { screen: 'service', serviceId: value.serviceId } : { screen: 'service', path: value.path };
  if (value.screen === 'page') return { screen: 'page', pageKey: value.pageKey };
  if (value.screen === 'link') return { screen: 'link', url: value.url.trim() };
  return { screen: value.screen };
}

/** API value -> form value. */
export const fromApiDestination = (value) =>
  value
    ? { screen: value.screen, serviceId: value.serviceId ?? '', path: value.path ?? '', pageKey: value.pageKey ?? '', url: value.url ?? '' }
    : { ...EMPTY_DESTINATION };

/** Titles of the published content pages by key (page destinations). */
export function usePageTitles() {
  const { data } = usePagesList();
  return useMemo(() => new Map((data ?? []).map((page) => [page.key, page.title])), [data]);
}

/** "company-formation/new-company" for every service, from the admin flat list. */
export function useServiceSlugPaths(services) {
  return useMemo(() => {
    const byId = new Map((services ?? []).map((s) => [s.id, s]));
    return (services ?? []).map((service) => {
      const slugs = [];
      const titles = [];
      let node = service;
      let guard = 0;
      while (node && guard++ < 50) {
        slugs.unshift(node.slug);
        titles.unshift(node.title);
        node = node.parentId ? byId.get(node.parentId) : null;
      }
      return { id: service.id, path: slugs.join('/'), label: titles.join(' › '), depth: service.depth, isActive: service.isActive };
    });
  }, [services]);
}

/** Service of a destination: by its id, else (older campaigns) by its slug path. */
export const serviceOf = (value, servicePaths) =>
  (value.serviceId && servicePaths?.find((s) => s.id === value.serviceId)) || (value.path && servicePaths?.find((s) => s.path === value.path)) || null;

export function describeDestination(value, servicePaths, pageTitles) {
  if (!value) return 'صندوق الإشعارات';
  if (value.screen === 'service') return serviceOf(value, servicePaths)?.label ?? `خدمة: ${value.path || value.serviceId}`;
  if (value.screen === 'page') return `صفحة: ${pageTitles?.get(value.pageKey) ?? value.pageKey}`;
  if (value.screen === 'link') return value.url;
  return DESTINATION_OPTIONS.find((o) => o.value === value.screen)?.label ?? value.screen;
}

/** True for a plain https address without credentials (external notification links). */
export function isSafeHttpsUrl(value) {
  if (!value || value.length > 500 || /[\s"'<>\\]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && Boolean(url.hostname);
  } catch {
    return false;
  }
}
