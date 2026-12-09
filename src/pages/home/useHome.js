import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/auth/auth-context.js';
import { ROUTES } from '../../routes/routeConfig.js';
import { COMING_SOON } from './homeContent.js';

const NOTICE_MS = 3500;
const WELCOME_MS = 5000;
export const WELCOME_TOAST = 'أهلاً بيك في DQA! تم إنشاء حسابك بنجاح 🎉';

/**
 * Home page state: the real session (guest / signed in / signed out), the mobile menu, smooth
 * scrolling to in-page sections, and a polite notice for actions whose pages are not built yet.
 */
export function useHome() {
  const navigate = useNavigate();
  const { status, user, logout, welcomePending, consumeWelcome } = useAuth();
  const signedIn = status === 'authenticated';
  const isAdmin = signedIn && user?.role === 'admin';
  const location = useLocation();
  const inApp = signedIn || status === 'guest';

  const [menuOpen, setMenuOpen] = useState(false);
  const toggleMenu = useCallback(() => setMenuOpen((open) => !open), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  /** Scrolls to an in-page section without adding history entries, and moves focus to it. */
  const goToSection = useCallback((id) => (event) => {
    event?.preventDefault();
    setMenuOpen(false);
    // After the menu drawer has closed (it locks page scrolling and returns focus while open).
    window.setTimeout(() => {
      const target = document.getElementById(id);
      if (!target) return;
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    }, 0);
  }, []);

  // Arriving with a section hash (e.g. /#contact from a service's booking button): scroll to it once.
  useEffect(() => {
    const id = location.hash.replace(/^#/, '');
    if (!id) return undefined;
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 60);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  /** Toast: { text, tone: 'info' | 'success' }. */
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);
  const showNotice = useCallback((text, tone = 'info', ms = NOTICE_MS) => {
    window.clearTimeout(timer.current);
    setNotice({ text, tone });
    timer.current = window.setTimeout(() => setNotice(null), ms);
  }, []);
  const showComingSoon = useCallback(() => showNotice(COMING_SOON), [showNotice]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Right after a successful registration (email verified, signed in): welcome once.
  useEffect(() => {
    if (!welcomePending || !signedIn) return undefined;
    const show = window.setTimeout(() => {
      consumeWelcome();
      showNotice(WELCOME_TOAST, 'success', WELCOME_MS);
    }, 0);
    return () => window.clearTimeout(show);
  }, [welcomePending, signedIn, consumeWelcome, showNotice]);

  const signOut = useCallback(() => {
    setMenuOpen(false);
    void logout().then(() => navigate(ROUTES.home, { replace: true }));
  }, [logout, navigate]);

  return {
    signedIn,
    isAdmin,
    inApp,
    firstName: user?.firstName ?? '',
    menuOpen,
    toggleMenu,
    closeMenu,
    goToSection,
    notice,
    showComingSoon,
    signOut,
  };
}
