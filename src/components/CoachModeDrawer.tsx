import { useState } from 'react';
import {
  X,
  Download,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  GLOSSARY_CATEGORIES,
  PLAY_SITUATIONS,
  SKILL_LEVELS,
  type GlossaryCategory,
  type GlossaryTerm,
  type InteractivePlaySpec,
  type PlayDiagram,
  type PlayFilmExample,
  type PlaySituation,
  type SetPlay,
  type SkillLevel,
} from '../types';

interface CoachModeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  terms: GlossaryTerm[];
  plays: SetPlay[];
  hasCustomGlossary: boolean;
  hasCustomPlays: boolean;
  onSaveTerm: (term: GlossaryTerm, originalId?: string) => void;
  onDeleteTerm: (id: string) => void;
  onSavePlay: (play: SetPlay, originalId?: string) => void;
  onDeletePlay: (id: string) => void;
  onResetGlossary: () => void;
  onResetPlays: () => void;
  onExportGlossary: () => void;
  onExportPlays: () => void;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseCsv(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseLines(value: string): string[] {
  return value
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

interface TermDraft {
  originalId?: string;
  id: string;
  term: string;
  aliasesText: string;
  category: GlossaryCategory;
  level: SkillLevel;
  definition: string;
  onFieldTip: string;
  relatedTermsText: string;
  videoUrl: string;
}

interface PlayDraft {
  originalId?: string;
  id: string;
  name: string;
  situation: PlaySituation;
  formation: string;
  level: SkillLevel;
  summary: string;
  setupHistory: string;
  stepsText: string;
  whenToUseText: string;
  variationsText: string;
  coachingKeysText: string;
  relatedTermsText: string;
  diagramUrl: string;
  diagrams?: PlayDiagram[];
  videoUrl: string;
  filmExamples?: PlayFilmExample[];
  interactive?: InteractivePlaySpec;
}

const EMPTY_TERM_DRAFT: TermDraft = {
  id: '',
  term: '',
  aliasesText: '',
  category: 'Throws',
  level: 'Beginner',
  definition: '',
  onFieldTip: '',
  relatedTermsText: '',
  videoUrl: '',
};

const EMPTY_PLAY_DRAFT: PlayDraft = {
  id: '',
  name: '',
  situation: 'Midfield Offense',
  formation: 'Vert Stack',
  level: 'Beginner',
  summary: '',
  setupHistory: '',
  stepsText: '',
  whenToUseText: '',
  variationsText: '',
  coachingKeysText: '',
  relatedTermsText: '',
  diagramUrl: '',
  videoUrl: '',
};

export function CoachModeDrawer({
  isOpen,
  onClose,
  terms,
  plays,
  hasCustomGlossary,
  hasCustomPlays,
  onSaveTerm,
  onDeleteTerm,
  onSavePlay,
  onDeletePlay,
  onResetGlossary,
  onResetPlays,
  onExportGlossary,
  onExportPlays,
}: CoachModeDrawerProps) {
  const [section, setSection] = useState<'glossary' | 'plays'>('glossary');
  const [filterText, setFilterText] = useState('');
  const [termDraft, setTermDraft] = useState<TermDraft | null>(null);
  const [playDraft, setPlayDraft] = useState<PlayDraft | null>(null);
  const [idTouched, setIdTouched] = useState(false);

  if (!isOpen) return null;

  const startNewTerm = () => {
    setIdTouched(false);
    setTermDraft({ ...EMPTY_TERM_DRAFT });
  };

  const startEditTerm = (t: GlossaryTerm) => {
    setIdTouched(true);
    setTermDraft({
      originalId: t.id,
      id: t.id,
      term: t.term,
      aliasesText: t.aliases.join(', '),
      category: t.category,
      level: t.level,
      definition: t.definition,
      onFieldTip: t.onFieldTip,
      relatedTermsText: t.relatedTerms.join(', '),
      videoUrl: t.videoUrl || '',
    });
  };

  const submitTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termDraft || !termDraft.term.trim() || !termDraft.definition.trim()) return;
    const finalId = slugify(termDraft.id || termDraft.term);
    if (!finalId) return;

    onSaveTerm(
      {
        id: finalId,
        term: termDraft.term.trim(),
        aliases: parseCsv(termDraft.aliasesText),
        category: termDraft.category,
        level: termDraft.level,
        definition: termDraft.definition.trim(),
        onFieldTip: termDraft.onFieldTip.trim(),
        relatedTerms: parseCsv(termDraft.relatedTermsText),
        videoUrl: termDraft.videoUrl.trim(),
      },
      termDraft.originalId,
    );
    setTermDraft(null);
  };

  const startNewPlay = () => {
    setIdTouched(false);
    setPlayDraft({ ...EMPTY_PLAY_DRAFT });
  };

  const startEditPlay = (p: SetPlay) => {
    setIdTouched(true);
    setPlayDraft({
      originalId: p.id,
      id: p.id,
      name: p.name,
      situation: p.situation,
      formation: p.formation,
      level: p.level,
      summary: p.summary,
      setupHistory: p.setupHistory || '',
      stepsText: p.steps.join('\n'),
      whenToUseText: (p.whenToUse || []).join('\n'),
      variationsText: (p.variations || []).join('\n'),
      coachingKeysText: p.coachingKeys.join('\n'),
      relatedTermsText: p.relatedTerms.join(', '),
      diagramUrl: p.diagramUrl || '',
      diagrams: p.diagrams,
      videoUrl: p.videoUrl || '',
      filmExamples: p.filmExamples,
      interactive: p.interactive,
    });
  };

  const submitPlay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playDraft || !playDraft.name.trim() || !playDraft.summary.trim()) return;
    const finalId = slugify(playDraft.id || playDraft.name);
    if (!finalId) return;

    const whenToUse = parseLines(playDraft.whenToUseText);
    const variations = parseLines(playDraft.variationsText);
    const trimmedDiagram = playDraft.diagramUrl.trim();

    onSavePlay(
      {
        id: finalId,
        name: playDraft.name.trim(),
        situation: playDraft.situation,
        formation: playDraft.formation.trim() || 'Vert Stack',
        level: playDraft.level,
        summary: playDraft.summary.trim(),
        ...(playDraft.setupHistory.trim() ? { setupHistory: playDraft.setupHistory.trim() } : {}),
        steps: parseLines(playDraft.stepsText),
        ...(whenToUse.length > 0 ? { whenToUse } : {}),
        ...(variations.length > 0 ? { variations } : {}),
        coachingKeys: parseLines(playDraft.coachingKeysText),
        relatedTerms: parseCsv(playDraft.relatedTermsText),
        diagramUrl: trimmedDiagram,
        ...(playDraft.diagrams && playDraft.diagrams.length > 0
          ? {
              diagrams: trimmedDiagram
                ? [{ ...playDraft.diagrams[0], url: trimmedDiagram }, ...playDraft.diagrams.slice(1)]
                : playDraft.diagrams,
            }
          : {}),
        videoUrl: playDraft.videoUrl.trim(),
        ...(playDraft.filmExamples && playDraft.filmExamples.length > 0
          ? { filmExamples: playDraft.filmExamples }
          : {}),
        ...(playDraft.interactive ? { interactive: playDraft.interactive } : {}),
      },
      playDraft.originalId,
    );
    setPlayDraft(null);
  };

  const q = filterText.trim().toLowerCase();
  const visibleTerms = terms
    .filter((t) => !q || t.term.toLowerCase().includes(q) || t.id.toLowerCase().includes(q))
    .sort((a, b) => a.term.localeCompare(b.term));
  const visiblePlays = plays.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coach-mode-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 id="coach-mode-title" className="text-base font-extrabold text-slate-900 dark:text-white">
              Coach Mode
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edits save locally in your browser. Export JSON to commit to GitHub.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Coach Mode"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Export & Reset Bar */}
        <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportGlossary}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download glossary.json</span>
          </button>
          <button
            type="button"
            onClick={onExportPlays}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download plays.json</span>
          </button>
          {(hasCustomGlossary || hasCustomPlays) && (
            <button
              type="button"
              onClick={() => {
                onResetGlossary();
                onResetPlays();
                setTermDraft(null);
                setPlayDraft(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}
        </div>

        {/* Section Tabs */}
        <div className="px-4 sm:px-5 pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSection('glossary');
              setPlayDraft(null);
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              section === 'glossary'
                ? 'bg-[var(--accent)] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Glossary ({terms.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSection('plays');
              setTermDraft(null);
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              section === 'plays'
                ? 'bg-[var(--accent)] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Set Plays ({plays.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {section === 'glossary' && termDraft && (
            <form onSubmit={submitTerm} className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {termDraft.originalId ? 'Edit Glossary Term' : 'Add Glossary Term'}
                </h3>
                <button
                  type="button"
                  onClick={() => setTermDraft(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Term Name *
                  <input
                    required
                    type="text"
                    value={termDraft.term}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTermDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              term: val,
                              id: idTouched ? prev.id : slugify(val),
                            }
                          : null,
                      );
                    }}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Slug ID *
                  <input
                    required
                    type="text"
                    value={termDraft.id}
                    onChange={(e) => {
                      setIdTouched(true);
                      setTermDraft((prev) => (prev ? { ...prev, id: slugify(e.target.value) } : null));
                    }}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Category
                  <select
                    value={termDraft.category}
                    onChange={(e) =>
                      setTermDraft((prev) =>
                        prev ? { ...prev, category: e.target.value as GlossaryCategory } : null,
                      )
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  >
                    {GLOSSARY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Skill Level
                  <select
                    value={termDraft.level}
                    onChange={(e) =>
                      setTermDraft((prev) =>
                        prev ? { ...prev, level: e.target.value as SkillLevel } : null,
                      )
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  >
                    {SKILL_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Aliases (comma-separated)
                <input
                  type="text"
                  placeholder="Forehand, Sidearm"
                  value={termDraft.aliasesText}
                  onChange={(e) =>
                    setTermDraft((prev) => (prev ? { ...prev, aliasesText: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Definition *
                <textarea
                  required
                  rows={3}
                  value={termDraft.definition}
                  onChange={(e) =>
                    setTermDraft((prev) => (prev ? { ...prev, definition: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                On-Field Coaching Tip
                <textarea
                  rows={2}
                  value={termDraft.onFieldTip}
                  onChange={(e) =>
                    setTermDraft((prev) => (prev ? { ...prev, onFieldTip: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Related Term IDs (comma-separated)
                  <input
                    type="text"
                    placeholder="flick, force, break-throw"
                    value={termDraft.relatedTermsText}
                    onChange={(e) =>
                      setTermDraft((prev) =>
                        prev ? { ...prev, relatedTermsText: e.target.value } : null,
                      )
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Video URL (optional)
                  <input
                    type="url"
                    placeholder="https://..."
                    value={termDraft.videoUrl}
                    onChange={(e) =>
                      setTermDraft((prev) => (prev ? { ...prev, videoUrl: e.target.value } : null))
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Term Locally</span>
              </button>
            </form>
          )}

          {section === 'plays' && playDraft && (
            <form onSubmit={submitPlay} className="space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {playDraft.originalId ? 'Edit Set Play' : 'Add Set Play'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPlayDraft(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Play Name *
                  <input
                    required
                    type="text"
                    value={playDraft.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlayDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              name: val,
                              id: idTouched ? prev.id : slugify(val),
                            }
                          : null,
                      );
                    }}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Slug ID *
                  <input
                    required
                    type="text"
                    value={playDraft.id}
                    onChange={(e) => {
                      setIdTouched(true);
                      setPlayDraft((prev) => (prev ? { ...prev, id: slugify(e.target.value) } : null));
                    }}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Situation
                  <select
                    value={playDraft.situation}
                    onChange={(e) =>
                      setPlayDraft((prev) =>
                        prev ? { ...prev, situation: e.target.value as PlaySituation } : null,
                      )
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  >
                    {PLAY_SITUATIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Formation
                  <input
                    type="text"
                    value={playDraft.formation}
                    onChange={(e) =>
                      setPlayDraft((prev) => (prev ? { ...prev, formation: e.target.value } : null))
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Level
                  <select
                    value={playDraft.level}
                    onChange={(e) =>
                      setPlayDraft((prev) =>
                        prev ? { ...prev, level: e.target.value as SkillLevel } : null,
                      )
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  >
                    {SKILL_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Summary *
                <textarea
                  required
                  rows={2}
                  value={playDraft.summary}
                  onChange={(e) =>
                    setPlayDraft((prev) => (prev ? { ...prev, summary: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Setup &amp; History (optional)
                <textarea
                  rows={2}
                  value={playDraft.setupHistory}
                  onChange={(e) =>
                    setPlayDraft((prev) => (prev ? { ...prev, setupHistory: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Steps (one step per line)
                <textarea
                  rows={4}
                  value={playDraft.stepsText}
                  onChange={(e) =>
                    setPlayDraft((prev) => (prev ? { ...prev, stepsText: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                When to Use (optional, one per line)
                <textarea
                  rows={2}
                  value={playDraft.whenToUseText}
                  onChange={(e) =>
                    setPlayDraft((prev) => (prev ? { ...prev, whenToUseText: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Variations &amp; Reads (optional, one per line)
                <textarea
                  rows={2}
                  value={playDraft.variationsText}
                  onChange={(e) =>
                    setPlayDraft((prev) => (prev ? { ...prev, variationsText: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Coaching Keys (one reminder per line)
                <textarea
                  rows={3}
                  value={playDraft.coachingKeysText}
                  onChange={(e) =>
                    setPlayDraft((prev) =>
                      prev ? { ...prev, coachingKeysText: e.target.value } : null,
                    )
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Related Glossary IDs (comma-separated)
                <input
                  type="text"
                  placeholder="vert-stack, pioneer-cut, huck"
                  value={playDraft.relatedTermsText}
                  onChange={(e) =>
                    setPlayDraft((prev) =>
                      prev ? { ...prev, relatedTermsText: e.target.value } : null,
                    )
                  }
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Diagram Path or URL (optional)
                  <input
                    type="text"
                    placeholder="diagrams/my-play.png"
                    value={playDraft.diagramUrl}
                    onChange={(e) =>
                      setPlayDraft((prev) => (prev ? { ...prev, diagramUrl: e.target.value } : null))
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Video URL (optional)
                  <input
                    type="url"
                    placeholder="https://..."
                    value={playDraft.videoUrl}
                    onChange={(e) =>
                      setPlayDraft((prev) => (prev ? { ...prev, videoUrl: e.target.value } : null))
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Play Locally</span>
              </button>
            </form>
          )}

          {/* List & Add Controls when not editing */}
          {((section === 'glossary' && !termDraft) || (section === 'plays' && !playDraft)) && (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder={`Filter ${section === 'glossary' ? 'terms' : 'plays'}...`}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button
                  type="button"
                  onClick={section === 'glossary' ? startNewTerm : startNewPlay}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{section === 'glossary' ? 'Add Term' : 'Add Play'}</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                {section === 'glossary'
                  ? visibleTerms.map((t) => (
                      <div key={t.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {t.term}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {t.category} · {t.level}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditTerm(t)}
                            aria-label={`Edit ${t.term}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTerm(t.id)}
                            aria-label={`Delete ${t.term}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  : visiblePlays.map((p) => (
                      <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {p.situation} · {p.formation}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditPlay(p)}
                            aria-label={`Edit ${p.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePlay(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
