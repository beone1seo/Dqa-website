import { useEffect } from 'react';

/** Width from which the header shows the full navigation (the menu is closed and hidden). */
const DESKTOP_QUERY = '(min-width: 1024px)';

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
