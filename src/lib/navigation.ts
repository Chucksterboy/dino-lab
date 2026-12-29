import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Species } from '../data';

type Page = 'library' | 'compare' | 'combat' | 'table' | 'mutations' | 'map' | 'night' | 'patches' | 'themes';
type Destination = { view: Page } | { view: 'species'; specimen: Species };
type PageValues = Map<string, unknown>;
const maxVisits = 100;
type Visit = {
  pageId: number;
  destination: Destination;
  section?: string;
  values: PageValues;
  top: number;
  tables: [number, number][];
};

export const PageContext = createContext<{
  values: PageValues;
  section?: string;
  showSection: (section: string | undefined) => void;
} | null>(null);

// Remember controls for this visit without adding a history step for every edit.
// Keep only small values here, never DOM elements, map assets or live device state.
export function usePageState<T>(key: string, initial: T | (() => T)) {
  const values = useContext(PageContext)?.values;
  const state = useState<T>(() => {
    if (values?.has(key)) return values.get(key) as T;
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });
  const [value] = state;
  useLayoutEffect(() => { values?.set(key, value); }, [values, key, value]);
  return state;
}

export function usePageSection<T extends string>(sections: readonly T[]) {
  const page = useContext(PageContext);
  const [local, setLocal] = useState(sections[0]);
  if (!page) return [local, setLocal] as const;
  const section = sections.find(item => item === page.section) ?? sections[0];
  return [section, (next: T) => page.showSection(next === sections[0] ? undefined : next)] as const;
}

function pageKey(page: Destination) {
  return page.view === 'species' ? 'species-' + page.specimen.id : page.view;
}

function newVisit(destination: Destination, pageId: number): Visit {
  return { destination, pageId, values: new Map(), top: 0, tables: [] };
}

function handleDialog(direction: number) {
  const dialog = document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
  if (!dialog) return false;
  if (direction < 0) {
    if (dialog instanceof HTMLDialogElement) dialog.close();
    else dialog.querySelector<HTMLButtonElement>('[data-history-dismiss]')?.click();
  }
  return true;
}

export function useNavigation() {
  const [visit, setVisit] = useState(() => newVisit({ view: 'library' }, 0));
  const trail = useRef({ entries: [visit], index: 0, offset: 0, lastPageId: 0 });
  const mounted = useRef<{element: HTMLDivElement; visit: Visit} | null>(null);

  // AnimatePresence waits for the old page to leave. Restore only when the
  // destination actually mounts, even if several clicks arrived mid-transition.
  const pageRef = useCallback((element: HTMLDivElement | null) => {
    mounted.current = element ? { element, visit } : null;
    if (!element?.parentElement) return;
    element.parentElement.scrollTop = visit.top;
    element.querySelectorAll<HTMLElement>('[data-history-scroll]').forEach((table, i) => {
      const position = visit.tables[i];
      if (position) [table.scrollLeft, table.scrollTop] = position;
    });
  }, [visit]);

  // Switching sections keeps the same motion element and its ref mounted.
  useLayoutEffect(() => {
    const current = mounted.current;
    if (current && current.visit !== visit && current.visit.pageId === visit.pageId) {
      pageRef(current.element);
    }
  }, [visit, pageRef]);

  const rememberScroll = useCallback(() => {
    const current = mounted.current;
    if (!current) return;
    current.visit.top = current.element.parentElement?.scrollTop ?? 0;
    current.visit.tables = Array.from(current.element.querySelectorAll<HTMLElement>('[data-history-scroll]'),
      table => [table.scrollLeft, table.scrollTop]);
  }, []);

  const navigate = useCallback((destination: Destination, section?: string) => {
    const { entries, index } = trail.current;
    const previous = entries[index];
    const samePage = pageKey(previous.destination) === pageKey(destination);
    if (samePage && previous.section === section) return;
    rememberScroll();
    const next = newVisit(destination, samePage ? previous.pageId : ++trail.current.lastPageId);
    next.section = section;
    if (samePage) {
      next.values = previous.values;
      next.top = previous.top;
    }
    // The WebView owns Back/Forward, including mice mapped to browser actions.
    // Only store an index in its history, never the full species dataset.
    window.history.pushState({ dinoLab: trail.current.offset + index + 1 }, '');
    entries.splice(index + 1, entries.length, next);
    if (entries.length > maxVisits) {
      entries.shift();
      trail.current.offset++;
    }
    trail.current.index = entries.length - 1;
    setVisit(next);
  }, [rememberScroll]);

  const move = useCallback((direction: -1 | 1) => {
    if (handleDialog(direction)) return;
    const { entries, index } = trail.current;
    if (entries[index + direction]) window.history.go(direction);
  }, []);

  useLayoutEffect(() => {
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    window.history.replaceState({ dinoLab: 0 }, '');
    const onPopState = (event: PopStateEvent) => {
      if (!Number.isInteger(event.state?.dinoLab)) return;
      const index = event.state.dinoLab - trail.current.offset;
      const next = trail.current.entries[index];
      if (!next || index === trail.current.index) return;
      if (handleDialog(index - trail.current.index)) {
        window.history.go(trail.current.index - index);
        return;
      }
      rememberScroll();
      trail.current.index = index;
      setVisit(next);
    };
    const onMouse = (event: MouseEvent) => {
      if (event.button !== 3 && event.button !== 4) return;
      // WebView2 can also navigate on release. Consume the entire side-button
      // gesture and move just once, leaving the three primary buttons alone.
      event.preventDefault();
      event.stopPropagation();
      if (event.type === 'mouseup') move(event.button === 3 ? -1 : 1);
    };
    const mouseEvents = ['mousedown', 'mouseup', 'auxclick'] as const;
    for (const name of mouseEvents) window.addEventListener(name, onMouse, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.history.scrollRestoration = restoration;
      for (const name of mouseEvents) window.removeEventListener(name, onMouse, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, [rememberScroll, move]);

  const setView = useCallback((view: Page) => navigate({ view }), [navigate]);
  const open = useCallback((specimen: Species) => navigate({ view: 'species', specimen }), [navigate]);
  const context = useMemo(() => ({
    values: visit.values,
    section: visit.section,
    showSection: (section?: string) => navigate(visit.destination, section),
  }), [visit, navigate]);
  return { destination: visit.destination, key: visit.pageId, context, pageRef, setView, open, move };
}
