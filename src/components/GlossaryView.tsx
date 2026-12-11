import { useState, useMemo, useEffect } from 'react';
import {
  Search,
  X,
  Link2,
  Check,
  ExternalLink,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import {
  GLOSSARY_CATEGORIES,
  SKILL_LEVELS,
  type GlossaryCategory,
  type GlossaryTerm,
  type SkillLevel,
} from '../types';

interface GlossaryViewProps {
  terms: GlossaryTerm[];
  activeTermId: string | null;
  onSelectTerm: (termId: string) => void;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const LEVEL_BADGE_CLASSES: Record<SkillLevel, string> = {
  Beginner: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  Intermediate: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  Advanced: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
};

function getInitialLetter(termName: string): string {
  const ch = termName.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(ch) ? ch : '#';
}

export function GlossaryView({ terms, activeTermId, onSelectTerm }: GlossaryViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | GlossaryCategory>('All');
  const [level, setLevel] = useState<'All' | SkillLevel>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const termMap = useMemo(() => {
    const map = new Map<string, GlossaryTerm>();
    for (const t of terms) map.set(t.id, t);
    return map;
  }, [terms]);

  // If deep-linked or cross-linked to a term hidden by active filters, reset filters so it is visible
  useEffect(() => {
    if (!activeTermId) return;
    const target = termMap.get(activeTermId);
    if (!target) return;

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      target.term.toLowerCase().includes(q) ||
      target.aliases.some((a) => a.toLowerCase().includes(q)) ||
      target.definition.toLowerCase().includes(q) ||
      target.onFieldTip.toLowerCase().includes(q);
    const matchesCat = category === 'All' || target.category === category;
    const matchesLevel = level === 'All' || target.level === level;

    if (!matchesSearch || !matchesCat || !matchesLevel) {
      setSearch('');
      setCategory('All');
      setLevel('All');
    }
  }, [activeTermId, termMap]); // intentionally only react when activeTermId changes

  // Scroll highlighted term card into view
  useEffect(() => {
    if (!activeTermId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`term-card-${activeTermId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeTermId, search, category, level]);

  const filteredTerms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...terms]
      .filter((t) => {
        if (category !== 'All' && t.category !== category) return false;
        if (level !== 'All' && t.level !== level) return false;
        if (!q) return true;
        return (
          t.term.toLowerCase().includes(q) ||
          t.aliases.some((a) => a.toLowerCase().includes(q)) ||
          t.definition.toLowerCase().includes(q) ||
          t.onFieldTip.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.term.localeCompare(b.term));
  }, [terms, search, category, level]);

  const groupedByLetter = useMemo(() => {
    const groups = new Map<string, GlossaryTerm[]>();
    for (const t of filteredTerms) {
      const letter = getInitialLetter(t.term);
      const list = groups.get(letter) || [];
      list.push(t);
      groups.set(letter, list);
    }
    return Array.from(groups.entries());
  }, [filteredTerms]);

  const availableLetters = useMemo(() => {
    return new Set(groupedByLetter.map(([letter]) => letter));
  }, [groupedByLetter]);

  const hasActiveFilters = search.trim() !== '' || category !== 'All' || level !== 'All';

  const handleCopyLink = async (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#term/${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      onSelectTerm(id);
    }
  };

  const scrollToLetter = (letter: string) => {
    const el = document.getElementById(`letter-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section aria-label="Glossary" className="space-y-4">
      {/* Search + Filter Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search terms, slang, or definitions (e.g. taco, pioneer, blasting)..."
            aria-label="Search glossary"
            className="w-full pl-10 pr-10 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['All', ...GLOSSARY_CATEGORIES] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Level Pills + Result Count */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['All', ...SKILL_LEVELS] as const).map((lvl) => {
              const active = level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-2.5 py-1 min-h-[32px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-orange-500/10 text-[var(--accent)]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="text-slate-800 dark:text-slate-200">{filteredTerms.length}</strong>{' '}
              {filteredTerms.length === 1 ? 'term' : 'terms'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                  setLevel('All');
                }}
                className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* A-Z Quick Jump Bar */}
        <div
          aria-label="Alphabetical quick jump"
          className="flex items-center gap-0.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100 dark:border-slate-800"
        >
          {ALPHABET.map((letter) => {
            const enabled = availableLetters.has(letter);
            return (
              <button
                key={letter}
                type="button"
                disabled={!enabled}
                onClick={() => scrollToLetter(letter)}
                className={`shrink-0 w-7 h-7 rounded-md text-[11px] font-bold transition-colors ${
                  enabled
                    ? 'text-slate-700 dark:text-slate-200 hover:bg-orange-500/15 hover:text-[var(--accent)] cursor-pointer'
                    : 'text-slate-300 dark:text-slate-700 cursor-default'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {filteredTerms.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No glossary terms match your filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setLevel('All');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Show All Terms
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByLetter.map(([letter, items]) => (
            <div key={letter} id={`letter-${letter}`} className="scroll-mt-20 space-y-2.5">
              <div className="flex items-center gap-2 px-1">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-extrabold">
                  {letter}
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {items.map((item) => {
                  const isActive = activeTermId === item.id;
                  return (
                    <article
                      key={item.id}
                      id={`term-card-${item.id}`}
                      className={`scroll-mt-24 rounded-2xl border bg-white dark:bg-slate-900 p-4 shadow-xs transition-all flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-2.5">
                        {/* Card Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                              {item.term}
                            </h3>
                            {item.aliases.length > 0 && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Also: {item.aliases.join(' · ')}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopyLink(item.id)}
                            title="Copy deep link to this term"
                            aria-label={`Copy link to ${item.term}`}
                            className="shrink-0 inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Category & Level Badges */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {item.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              LEVEL_BADGE_CLASSES[item.level]
                            }`}
                          >
                            {item.level}
                          </span>
                        </div>

                        {/* Definition */}
                        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                          {item.definition}
                        </p>

                        {/* On-Field Tip */}
                        {item.onFieldTip && (
                          <div className="rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-900/50 px-3 py-2 flex items-start gap-2">
                            <Lightbulb className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                            <p className="text-xs leading-relaxed text-slate-800 dark:text-orange-100">
                              <span className="font-bold">On-Field Tip:</span> {item.onFieldTip}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Footer: Related Terms + Optional Film Link */}
                      {(item.relatedTerms.length > 0 || item.videoUrl) && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.relatedTerms.map((relId) => {
                              const relTerm = termMap.get(relId);
                              if (!relTerm) return null;
                              return (
                                <button
                                  key={relId}
                                  type="button"
                                  onClick={() => onSelectTerm(relId)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                                >
                                  {relTerm.term}
                                </button>
                              );
                            })}
                          </div>

                          {item.videoUrl && (
                            <a
                              href={item.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                            >
                              <span>Watch Clip</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
