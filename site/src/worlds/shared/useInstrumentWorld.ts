import { useEffect, useRef, useState } from 'react';
import { getWorldById, type WorldEntry } from '../registry';
import {
  EDITORIAL_SPRINT_META,
  getSandboxBadgeText,
  validateSprintRunSlot,
  type EditorialSprintId,
  type SprintEditorialMeta,
  type ValidatedSprintSlot,
} from './sprintSlotValidation';

export const WORLD_FONT_URLS: Readonly<Record<Exclude<EditorialSprintId, 'kl-judges'>, string>> = {
  'offline-rl-dpo':
    'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap',
  'social-influence':
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500;1,600&family=Manrope:wght@400;500;600;700&display=swap',
  'paired-arena':
    'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;1,800;1,900&family=IBM+Plex+Mono:wght@400;500;600&display=swap',
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

export interface InstrumentWorldState<TRun extends object> {
  readonly meta: SprintEditorialMeta;
  readonly registryEntry: WorldEntry;
  readonly validated: ValidatedSprintSlot<TRun>;
  readonly provenance: string;
  readonly h1Ref: React.RefObject<HTMLHeadingElement | null>;
  readonly reduced: boolean;
  readonly fontsReady: boolean;
}

export function useInstrumentWorld<TRun extends object>(
  id: Exclude<EditorialSprintId, 'kl-judges'>,
  rawSlot: unknown,
  reducedMotion: boolean,
  onExitToDesktop: () => void
): InstrumentWorldState<TRun> {
  const meta = EDITORIAL_SPRINT_META[id];
  const registryEntry = getWorldById(id);
  const validated = validateSprintRunSlot<TRun>(rawSlot, id);
  const provenance = getSandboxBadgeText(meta.sprint, validated);

  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const exitCalledRef = useRef<boolean>(false);

  const [mediaReduced, setMediaReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [fontsReady, setFontsReady] = useState<boolean>(false);

  // Live prefers-reduced-motion subscription
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (ev: MediaQueryListEvent) => setMediaReduced(ev.matches);
    setMediaReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Dynamically install only the active world's Google Fonts stylesheet
  useEffect(() => {
    const href = WORLD_FONT_URLS[id];
    const existing = document.head.querySelector<HTMLLinkElement>(
      `link[rel="stylesheet"][href="${href}"]`
    );
    let ownedLink: HTMLLinkElement | null = null;
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.dataset.worldFont = id;
      document.head.appendChild(link);
      ownedLink = link;
    }

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }

    return () => {
      cancelled = true;
      if (ownedLink && ownedLink.parentNode) {
        ownedLink.parentNode.removeChild(ownedLink);
      }
    };
  }, [id]);

  // Scroll to top, focus sole h1, manage document.title
  useEffect(() => {
    exitCalledRef.current = false;
    const prevTitle = document.title;
    document.title = `Sprint ${meta.padded} — ${meta.displayTitle.join(' ')} · Social RL Lab`;
    window.scrollTo(0, 0);
    h1Ref.current?.focus({ preventScroll: true });
    return () => {
      document.title = prevTitle;
    };
  }, [meta.padded, meta.displayTitle]);

  // Escape invokes onExitToDesktop once unless prevented, composing, or editing a form field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (e.defaultPrevented || e.isComposing) return;
      if (isEditableTarget(e.target)) return;
      if (exitCalledRef.current) return;
      exitCalledRef.current = true;
      onExitToDesktop();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExitToDesktop]);

  return {
    meta,
    registryEntry,
    validated,
    provenance,
    h1Ref,
    reduced: reducedMotion || mediaReduced,
    fontsReady,
  };
}
