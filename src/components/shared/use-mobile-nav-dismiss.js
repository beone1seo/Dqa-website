import { useEffect } from 'react';

/** Width from which the header shows the full navigation (the menu is closed and hidden). */
const DESKTOP_QUERY = '(min-width: 1024px)';

/**
 * Open / close behaviour of the mobile navigation menu (design reference
 * dqa_web_pricing_desktop_responsive.html, "Mobile Menu Drawer"): while open, a tap or click
 * anywhere outside the header closes it (pointer events: mouse, touch and pen alike), Escape
 * closes it and returns focus to the menu button, and growing to the desktop layout closes it.
 * Taps inside the header (the menu button included) are left to their own handlers, so the button
 * toggles instead of closing and reopening.
 */
export function useMobileNavDismiss({ open, onClose, headerRef, buttonRef }) {
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (headerRef.current?.contains(event.target)) return;
      onClose();
    };
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      onClose();
      buttonRef.current?.focus();
    };
    const desktop = window.matchMedia?.(DESKTOP_QUERY);
    const onWide = (event) => event.matches && onClose();
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    desktop?.addEventListener?.('change', onWide);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      desktop?.removeEventListener?.('change', onWide);
    };
  }, [open, onClose, headerRef, buttonRef]);
}
