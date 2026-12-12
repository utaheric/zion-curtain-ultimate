import { useState, useCallback, useMemo } from 'react';
import defaultGlossary from '../data/glossary.json';
import defaultPlays from '../data/plays.json';
import {
  GLOSSARY_CATEGORIES,
  PLAY_SITUATIONS,
  SKILL_LEVELS,
  type GlossaryTerm,
  type SetPlay,
} from '../types';

const GLOSSARY_STORAGE_KEY = 'zcu_glossary_delta_v2';
const PLAYS_STORAGE_KEY = 'zcu_plays_delta_v2';
const LEGACY_GLOSSARY_STORAGE_KEY = 'zcu_glossary_v1';
const LEGACY_PLAYS_STORAGE_KEY = 'zcu_plays_v1';

interface DeltaStore<T> {
  upserted: Record<string, T>;
  deletedIds: string[];
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

const EMPTY_DELTA = <T,>(): DeltaStore<T> => ({
  upserted: {},
  deletedIds: [],
});

const VALID_CATEGORIES = new Set<string>(GLOSSARY_CATEGORIES);
const VALID_LEVELS = new Set<string>(SKILL_LEVELS);
const VALID_SITUATIONS = new Set<string>(PLAY_SITUATIONS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isValidGlossaryTerm(value: unknown): value is GlossaryTerm {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.term === 'string' &&
    value.term.trim().length > 0 &&
    isStringArray(value.aliases) &&
    typeof value.category === 'string' &&
    VALID_CATEGORIES.has(value.category) &&
    typeof value.level === 'string' &&
    VALID_LEVELS.has(value.level) &&
    typeof value.definition === 'string' &&
    value.definition.trim().length > 0 &&
    typeof value.onFieldTip === 'string' &&
    isStringArray(value.relatedTerms)
  );
}

function isValidSetPlay(value: unknown): value is SetPlay {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.situation === 'string' &&
    VALID_SITUATIONS.has(value.situation) &&
    typeof value.formation === 'string' &&
    value.formation.trim().length > 0 &&
    typeof value.level === 'string' &&
    VALID_LEVELS.has(value.level) &&
    typeof value.summary === 'string' &&
    value.summary.trim().length > 0 &&
    isStringArray(value.steps) &&
    isStringArray(value.coachingKeys) &&
    isStringArray(value.relatedTerms)
  );
}

function readDelta<T>(
  key: string,
  validator: (item: unknown) => item is T,
): DeltaStore<T> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return EMPTY_DELTA<T>();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return EMPTY_DELTA<T>();

    const upserted: Record<string, T> = {};
    if (isRecord(parsed.upserted)) {
      for (const [id, item] of Object.entries(parsed.upserted)) {
        if (id && validator(item) && (item as { id: string }).id === id) {
          upserted[id] = item;
        }
      }
    }

    const deletedIds = Array.isArray(parsed.deletedIds)
      ? parsed.deletedIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : [];

    return { upserted, deletedIds };
  } catch {
    return EMPTY_DELTA<T>();
  }
}

function mergeWithDefaults<T extends { id: string }>(
  defaults: T[],
  delta: DeltaStore<T>,
): T[] {
  const deletedSet = new Set(delta.deletedIds);
  const defaultIds = new Set(defaults.map((item) => item.id));

  const merged = defaults
    .filter((item) => !deletedSet.has(item.id))
    .map((item) => delta.upserted[item.id] ?? item);

  for (const [id, item] of Object.entries(delta.upserted)) {
    if (!defaultIds.has(id) && !deletedSet.has(id)) {
      merged.push(item);
    }
  }

  return merged;
}

function hasDeltaChanges<T>(delta: DeltaStore<T>): boolean {
  return Object.keys(delta.upserted).length > 0 || delta.deletedIds.length > 0;
}

function formatStorageError(err: unknown): string {
  if (err instanceof Error && err.name === 'QuotaExceededError') {
    return 'Browser storage quota exceeded — edits remain active in this session, so export JSON to save them.';
  }
  return 'Could not save to browser storage — export JSON to avoid losing edits.';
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

const BUNDLED_GLOSSARY = defaultGlossary as GlossaryTerm[];
const BUNDLED_PLAYS = defaultPlays as SetPlay[];
const DEFAULT_GLOSSARY_IDS = new Set(BUNDLED_GLOSSARY.map((t) => t.id));
const DEFAULT_PLAY_IDS = new Set(BUNDLED_PLAYS.map((p) => p.id));

export function useAppData() {
  const [glossaryDelta, setGlossaryDelta] = useState<DeltaStore<GlossaryTerm>>(() =>
    readDelta<GlossaryTerm>(GLOSSARY_STORAGE_KEY, isValidGlossaryTerm),
  );
  const [playsDelta, setPlaysDelta] = useState<DeltaStore<SetPlay>>(() =>
    readDelta<SetPlay>(PLAYS_STORAGE_KEY, isValidSetPlay),
  );
  const [storageError, setStorageError] = useState<string | null>(null);

  const terms = useMemo(
    () => mergeWithDefaults(BUNDLED_GLOSSARY, glossaryDelta),
    [glossaryDelta],
  );
  const plays = useMemo(
    () => mergeWithDefaults(BUNDLED_PLAYS, playsDelta),
    [playsDelta],
  );
  const hasCustomGlossary = hasDeltaChanges(glossaryDelta);
  const hasCustomPlays = hasDeltaChanges(playsDelta);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  const persistGlossaryDelta = useCallback((nextDelta: DeltaStore<GlossaryTerm>) => {
    setGlossaryDelta(nextDelta);
    try {
      if (hasDeltaChanges(nextDelta)) {
        localStorage.setItem(GLOSSARY_STORAGE_KEY, JSON.stringify(nextDelta));
      } else {
        localStorage.removeItem(GLOSSARY_STORAGE_KEY);
      }
      setStorageError(null);
    } catch (err) {
      setStorageError(formatStorageError(err));
    }
  }, []);

  const persistPlaysDelta = useCallback((nextDelta: DeltaStore<SetPlay>) => {
    setPlaysDelta(nextDelta);
    try {
      if (hasDeltaChanges(nextDelta)) {
        localStorage.setItem(PLAYS_STORAGE_KEY, JSON.stringify(nextDelta));
      } else {
        localStorage.removeItem(PLAYS_STORAGE_KEY);
      }
      setStorageError(null);
    } catch (err) {
      setStorageError(formatStorageError(err));
    }
  }, []);

  const saveTerm = useCallback(
    (term: GlossaryTerm, originalId?: string): SaveResult => {
      const isCreate = !originalId;
      const isRename = Boolean(originalId && originalId !== term.id);
      if ((isCreate || isRename) && terms.some((t) => t.id === term.id)) {
        return {
          ok: false,
          error: `A glossary term with Slug ID "${term.id}" already exists. Choose a unique ID.`,
        };
      }

      const nextUpserted = { ...glossaryDelta.upserted, [term.id]: term };
      const nextDeleted = new Set(glossaryDelta.deletedIds);
      nextDeleted.delete(term.id);

      if (originalId && originalId !== term.id) {
        delete nextUpserted[originalId];
        if (DEFAULT_GLOSSARY_IDS.has(originalId)) {
          nextDeleted.add(originalId);
        }
      }

      persistGlossaryDelta({
        upserted: nextUpserted,
        deletedIds: Array.from(nextDeleted),
      });
      return { ok: true };
    },
    [terms, glossaryDelta, persistGlossaryDelta],
  );

  const deleteTerm = useCallback(
    (id: string) => {
      const isDefault = DEFAULT_GLOSSARY_IDS.has(id);
      const nextUpserted = { ...glossaryDelta.upserted };
      delete nextUpserted[id];
      const nextDeleted = new Set(glossaryDelta.deletedIds);
      if (isDefault) {
        nextDeleted.add(id);
      } else {
        nextDeleted.delete(id);
      }
      persistGlossaryDelta({
        upserted: nextUpserted,
        deletedIds: Array.from(nextDeleted),
      });
    },
    [glossaryDelta, persistGlossaryDelta],
  );

  const savePlay = useCallback(
    (play: SetPlay, originalId?: string): SaveResult => {
      const isCreate = !originalId;
      const isRename = Boolean(originalId && originalId !== play.id);
      if ((isCreate || isRename) && plays.some((p) => p.id === play.id)) {
        return {
          ok: false,
          error: `A play with Slug ID "${play.id}" already exists. Choose a unique ID.`,
        };
      }

      const nextUpserted = { ...playsDelta.upserted, [play.id]: play };
      const nextDeleted = new Set(playsDelta.deletedIds);
      nextDeleted.delete(play.id);

      if (originalId && originalId !== play.id) {
        delete nextUpserted[originalId];
        if (DEFAULT_PLAY_IDS.has(originalId)) {
          nextDeleted.add(originalId);
        }
      }

      persistPlaysDelta({
        upserted: nextUpserted,
        deletedIds: Array.from(nextDeleted),
      });
      return { ok: true };
    },
    [plays, playsDelta, persistPlaysDelta],
  );

  const deletePlay = useCallback(
    (id: string) => {
      const isDefault = DEFAULT_PLAY_IDS.has(id);
      const nextUpserted = { ...playsDelta.upserted };
      delete nextUpserted[id];
      const nextDeleted = new Set(playsDelta.deletedIds);
      if (isDefault) {
        nextDeleted.add(id);
      } else {
        nextDeleted.delete(id);
      }
      persistPlaysDelta({
        upserted: nextUpserted,
        deletedIds: Array.from(nextDeleted),
      });
    },
    [playsDelta, persistPlaysDelta],
  );

  const resetGlossary = useCallback(() => {
    try {
      localStorage.removeItem(GLOSSARY_STORAGE_KEY);
      localStorage.removeItem(LEGACY_GLOSSARY_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    setGlossaryDelta(EMPTY_DELTA<GlossaryTerm>());
    setStorageError(null);
  }, []);

  const resetPlays = useCallback(() => {
    try {
      localStorage.removeItem(PLAYS_STORAGE_KEY);
      localStorage.removeItem(LEGACY_PLAYS_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    setPlaysDelta(EMPTY_DELTA<SetPlay>());
    setStorageError(null);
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
    storageError,
    clearStorageError,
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
