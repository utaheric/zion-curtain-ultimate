import { useState, useCallback } from 'react';
import defaultGlossary from '../data/glossary.json';
import defaultPlays from '../data/plays.json';
import type { GlossaryTerm, SetPlay } from '../types';

const GLOSSARY_STORAGE_KEY = 'zcu_glossary_v1';
const PLAYS_STORAGE_KEY = 'zcu_plays_v1';

function readStored<T>(key: string, fallback: T[]): { data: T[]; isCustom: boolean } {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return { data: parsed as T[], isCustom: true };
      }
    }
  } catch {
    // Ignore invalid localStorage payloads and fall back to bundled JSON
  }
  return { data: fallback, isCustom: false };
}

function triggerJsonDownload(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function useAppData() {
  const initialGlossary = readStored<GlossaryTerm>(
    GLOSSARY_STORAGE_KEY,
    defaultGlossary as GlossaryTerm[],
  );
  const initialPlays = readStored<SetPlay>(
    PLAYS_STORAGE_KEY,
    defaultPlays as SetPlay[],
  );

  const [terms, setTerms] = useState<GlossaryTerm[]>(initialGlossary.data);
  const [hasCustomGlossary, setHasCustomGlossary] = useState<boolean>(initialGlossary.isCustom);

  const [plays, setPlays] = useState<SetPlay[]>(initialPlays.data);
  const [hasCustomPlays, setHasCustomPlays] = useState<boolean>(initialPlays.isCustom);

  const persistGlossary = useCallback((next: GlossaryTerm[]) => {
    setTerms(next);
    setHasCustomGlossary(true);
    try {
      localStorage.setItem(GLOSSARY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const persistPlays = useCallback((next: SetPlay[]) => {
    setPlays(next);
    setHasCustomPlays(true);
    try {
      localStorage.setItem(PLAYS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const saveTerm = useCallback(
    (term: GlossaryTerm, originalId?: string) => {
      const targetId = originalId || term.id;
      const exists = terms.some((t) => t.id === targetId);
      const next = exists
        ? terms.map((t) => (t.id === targetId ? term : t))
        : [...terms, term];
      persistGlossary(next);
    },
    [terms, persistGlossary],
  );

  const deleteTerm = useCallback(
    (id: string) => {
      persistGlossary(terms.filter((t) => t.id !== id));
    },
    [terms, persistGlossary],
  );

  const savePlay = useCallback(
    (play: SetPlay, originalId?: string) => {
      const targetId = originalId || play.id;
      const exists = plays.some((p) => p.id === targetId);
      const next = exists
        ? plays.map((p) => (p.id === targetId ? play : p))
        : [...plays, play];
      persistPlays(next);
    },
    [plays, persistPlays],
  );

  const deletePlay = useCallback(
    (id: string) => {
      persistPlays(plays.filter((p) => p.id !== id));
    },
    [plays, persistPlays],
  );

  const resetGlossary = useCallback(() => {
    localStorage.removeItem(GLOSSARY_STORAGE_KEY);
    setTerms(defaultGlossary as GlossaryTerm[]);
    setHasCustomGlossary(false);
  }, []);

  const resetPlays = useCallback(() => {
    localStorage.removeItem(PLAYS_STORAGE_KEY);
    setPlays(defaultPlays as SetPlay[]);
    setHasCustomPlays(false);
  }, []);

  const exportGlossaryJson = useCallback(() => {
    const sorted = [...terms].sort((a, b) => a.id.localeCompare(b.id));
    triggerJsonDownload('glossary.json', sorted);
  }, [terms]);

  const exportPlaysJson = useCallback(() => {
    triggerJsonDownload('plays.json', plays);
  }, [plays]);

  return {
    terms,
    plays,
    hasCustomGlossary,
    hasCustomPlays,
    saveTerm,
    deleteTerm,
    savePlay,
    deletePlay,
    resetGlossary,
    resetPlays,
    exportGlossaryJson,
    exportPlaysJson,
  };
}
