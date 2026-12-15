import { useCallback, useEffect, useRef, useState } from 'react';

const READING_LINE = { page: 120, box: 80 };
/** Keys that scroll the page: they hand control back to scroll tracking after a click. */
const SCROLL_KEYS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ']);

export function useActiveSection(ids, { containerRef, headerSelector } = {}) {
  const [active, setActive] = useState(ids[0]);
  /** Set while a selection's programmatic scroll runs: scroll events are then ignored. */
  const selected = useRef(null);
  const key = ids.join('|');

  const compute = useCallback(() => {
    const container = containerRef?.current ?? null;
    const header = headerSelector ? document.querySelector(headerSelector) : null;
    const rootTop = container ? container.getBoundingClientRect().top : 0;
    const line = container ? rootTop + READING_LINE.box : (header ? header.getBoundingClientRect().bottom : 0) + READING_LINE.page;

    const scroller = container ?? document.scrollingElement ?? document.documentElement;
    const viewport = container ? container.clientHeight : window.innerHeight;
    const atBottom = scroller.scrollTop + viewport >= scroller.scrollHeight - 2;
    const sections = key.split('|');
    if (atBottom) return sections[sections.length - 1];

    let current = sections[0];
    for (const id of sections) {
      const element = document.getElementById(id);
      if (element && element.getBoundingClientRect().top <= line) current = id;
      else if (element) break;
    }
    return current;
  }, [key, containerRef, headerSelector]);

  useEffect(() => {
    const container = containerRef?.current ?? null;
    const target = container ?? window;
    let frame = 0;
    const onScroll = () => {
      if (selected.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setActive(compute()));
    };
    const release = () => {
      if (!selected.current) return;
      selected.current = null;
      onScroll();
    };
    const onKey = (event) => SCROLL_KEYS.has(event.key) && release();
    // Pressing the scrollbar itself (its events target the scrolling element, not the content).
    const onPress = (event) => event.target === (container ?? document.documentElement) && release();

    frame = requestAnimationFrame(() => setActive(compute()));
    target.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // User-initiated scrolling ends a selection's hold.
    const userTarget = container ?? window;
    userTarget.addEventListener('wheel', release, { passive: true });
    userTarget.addEventListener('touchmove', release, { passive: true });
    userTarget.addEventListener('mousedown', onPress);
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      userTarget.removeEventListener('wheel', release);
      userTarget.removeEventListener('touchmove', release);
      userTarget.removeEventListener('mousedown', onPress);
      window.removeEventListener('keydown', onKey);
    };
  }, [compute, containerRef]);

  /** Selects a section: highlights it immediately and scrolls it into view. */
  const select = useCallback((id, { focus = true } = {}) => {
    const element = document.getElementById(id);
    if (!element) return;
    selected.current = id;
    setActive(id);
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    if (focus) document.getElementById(`${id}-title`)?.focus({ preventScroll: true });
  }, []);

  return [active, select];
}
