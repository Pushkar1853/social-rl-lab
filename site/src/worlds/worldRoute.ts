import type { WorldId } from './registry';

const LAUNCHABLE_WORLD_IDS = new Set<WorldId>([
  'agreement-machine',
  'ai-parliament',
]);

export function isLaunchableWorldId(value: string | null): value is WorldId {
  return value !== null && LAUNCHABLE_WORLD_IDS.has(value as WorldId);
}

export function hasRecordHash(): boolean {
  return (
    typeof window !== 'undefined' &&
    /^#record=([a-z0-9-]+)$/i.test(window.location.hash)
  );
}

/**
 * Resolves the active world from either `?world=<id>`, `#world/<id>`,
 * or `#record=<id>` (for World 1 deep links).
 */
export function resolveWorldFromLocation(): WorldId | null {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const queryWorld = params.get('world');
  if (isLaunchableWorldId(queryWorld)) {
    return queryWorld;
  }

  const hash = window.location.hash;
  if (/^#record=([a-z0-9-]+)$/i.test(hash)) {
    return 'agreement-machine';
  }

  const hashMatch = hash.match(/^#world\/([a-z0-9-]+)$/i);
  if (hashMatch && isLaunchableWorldId(hashMatch[1])) {
    return hashMatch[1];
  }

  return null;
}

export function pushWorldRoute(worldId: WorldId): void {
  if (typeof window === 'undefined') return;
  if (worldId === 'agreement-machine' && hasRecordHash()) return;

  const url = new URL(window.location.href);
  url.searchParams.delete('world');
  url.hash = `#world/${worldId}`;
  window.history.pushState({ world: worldId }, '', url.toString());
}

export function clearWorldRoute(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const changed = url.searchParams.has('world') || url.hash.length > 0;
  if (!changed) return;
  url.searchParams.delete('world');
  url.hash = '';
  window.history.pushState(null, '', url.pathname + url.search);
}
