import { useState, useEffect, useCallback } from 'react';

export type AppTab = 'glossary' | 'plays' | 'flashcards';

interface RouteState {
  tab: AppTab;
  termId: string | null;
  playId: string | null;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return '';
  }
}

function parseHash(hash: string): RouteState {
  const clean = hash.replace(/^#\/?/, '').replace(/\/+$/, '').trim();
  const lower = clean.toLowerCase();
  if (!lower || lower === 'plays') {
    return { tab: 'plays', termId: null, playId: null };
  }
  if (lower === 'glossary') {
    return { tab: 'glossary', termId: null, playId: null };
  }
  if (lower.startsWith('term/')) {
    const id = safeDecode(clean.slice('term/'.length)).trim();
    return { tab: 'glossary', termId: id || null, playId: null };
  }
  if (lower.startsWith('play/')) {
    const id = safeDecode(clean.slice('play/'.length)).trim();
    return { tab: 'plays', termId: null, playId: id || null };
  }
  if (lower === 'flashcards') {
    return { tab: 'flashcards', termId: null, playId: null };
  }
  return { tab: 'plays', termId: null, playId: null };
}

export function useHashRoute() {
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateToTab = useCallback((tab: AppTab) => {
    const targetHash = `#${tab}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute({ tab, termId: null, playId: null });
    }
  }, []);

  const navigateToTerm = useCallback((termId: string) => {
    const targetHash = `#term/${encodeURIComponent(termId)}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute({ tab: 'glossary', termId, playId: null });
    }
  }, []);

  const navigateToPlay = useCallback((playId: string) => {
    const targetHash = `#play/${encodeURIComponent(playId)}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute({ tab: 'plays', termId: null, playId });
    }
  }, []);

  return {
    ...route,
    navigateToTab,
    navigateToTerm,
    navigateToPlay,
  };
}
