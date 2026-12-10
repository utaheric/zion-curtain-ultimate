import { useState, useMemo, useEffect } from 'react';
import {
  Shuffle,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  CheckCircle2,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import {
  GLOSSARY_CATEGORIES,
  SKILL_LEVELS,
  type GlossaryCategory,
  type GlossaryTerm,
  type SkillLevel,
} from '../types';

interface FlashcardsViewProps {
  terms: GlossaryTerm[];
  onSelectTerm: (termId: string) => void;
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function FlashcardsView({ terms, onSelectTerm }: FlashcardsViewProps) {
  const [category, setCategory] = useState<'All' | GlossaryCategory>('All');
  const [level, setLevel] = useState<'All' | SkillLevel>('All');
  const [deck, setDeck] = useState<GlossaryTerm[]>(() => terms);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [gotItIds, setGotItIds] = useState<Set<string>>(() => new Set());
  const [missedIds, setMissedIds] = useState<Set<string>>(() => new Set());
  const [completed, setCompleted] = useState(false);

  const filteredBase = useMemo(() => {
    return terms.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (level !== 'All' && t.level !== level) return false;
      return true;
    });
  }, [terms, category, level]);

  useEffect(() => {
    setDeck(filteredBase);
    setIndex(0);
    setFlipped(false);
    setGotItIds(new Set());
    setMissedIds(new Set());
    setCompleted(false);
  }, [filteredBase]);

  const currentCard = deck[index];

  const handleShuffle = () => {
    setDeck((prev) => shuffleArray(prev));
    setIndex(0);
    setFlipped(false);
    setCompleted(false);
  };

  const advance = () => {
    setFlipped(false);
    if (index + 1 >= deck.length) {
      setCompleted(true);
    } else {
      setIndex((i) => i + 1);
    }
  };

  const handlePrev = () => {
    if (index > 0) {
      setFlipped(false);
      setCompleted(false);
      setIndex((i) => i - 1);
    }
  };

  const handleMarkGotIt = () => {
    if (!currentCard) return;
    setGotItIds((prev) => new Set(prev).add(currentCard.id));
    setMissedIds((prev) => {
      const next = new Set(prev);
      next.delete(currentCard.id);
      return next;
    });
    advance();
  };

  const handleMarkReview = () => {
    if (!currentCard) return;
    setMissedIds((prev) => new Set(prev).add(currentCard.id));
    setGotItIds((prev) => {
      const next = new Set(prev);
      next.delete(currentCard.id);
      return next;
    });
    advance();
  };

  const handleStudyMissed = () => {
    const missedDeck = deck.filter((c) => missedIds.has(c.id));
    if (missedDeck.length === 0) return;
    setDeck(shuffleArray(missedDeck));
    setIndex(0);
    setFlipped(false);
    setMissedIds(new Set());
    setCompleted(false);
  };

  const handleRestartDeck = () => {
    setDeck(filteredBase);
    setIndex(0);
    setFlipped(false);
    setGotItIds(new Set());
    setMissedIds(new Set());
    setCompleted(false);
  };

  return (
    <section aria-label="Flashcards Study Mode" className="space-y-4 max-w-2xl mx-auto">
      {/* Controls & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Flashcards Quiz
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap a card to flip and test your Ultimate IQ.
            </p>
          </div>
          <button
            type="button"
            onClick={handleShuffle}
            disabled={deck.length <= 1}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle Deck</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            aria-label="Filter flashcards by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'All' | GlossaryCategory)}
            className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <option value="All">All Categories</option>
            {GLOSSARY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter flashcards by skill level"
            value={level}
            onChange={(e) => setLevel(e.target.value as 'All' | SkillLevel)}
            className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <option value="All">All Skill Levels</option>
            {SKILL_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {deck.length > 0 && (
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
            <span>
              Card <strong className="text-slate-900 dark:text-white">{Math.min(index + 1, deck.length)}</strong> of{' '}
              <strong className="text-slate-900 dark:text-white">{deck.length}</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {gotItIds.size} Got It
            </span>
          </div>
        )}
      </div>

      {/* Empty Deck */}
      {deck.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No terms match that category and skill level.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setLevel('All');
            }}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : completed ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Deck Complete!
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              You marked <strong>{gotItIds.size}</strong> Got It and{' '}
              <strong>{missedIds.size}</strong> for Review Again.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {missedIds.size > 0 && (
              <button
                type="button"
                onClick={handleStudyMissed}
                className="px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold cursor-pointer"
              >
                Study {missedIds.size} Missed {missedIds.size === 1 ? 'Card' : 'Cards'}
              </button>
            )}
            <button
              type="button"
              onClick={handleRestartDeck}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Restart Full Deck
            </button>
          </div>
        </div>
      ) : (
        currentCard && (
          <>
            {/* Interactive 3D Flip Card */}
            <div className="perspective">
              <div
                role="button"
                tabIndex={0}
                aria-label={flipped ? 'Flashcard back. Click to show term.' : 'Flashcard front. Click to reveal definition.'}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                className={`relative w-full min-h-[280px] sm:min-h-[300px] transition-transform duration-500 transform-style-3d cursor-pointer focus:outline-none ${
                  flipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face */}
                <div className="absolute inset-0 backface-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {currentCard.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-orange-500/10 text-[var(--accent)]">
                      {currentCard.level}
                    </span>
                  </div>

                  <div className="text-center space-y-2 my-auto py-4">
                    <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                      {currentCard.term}
                    </div>
                    {currentCard.aliases.length > 0 && (
                      <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        Also known as: {currentCard.aliases.join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="text-center text-xs font-semibold text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5">
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Tap card to reveal definition</span>
                  </div>
                </div>

                {/* Back Face */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border border-[var(--accent)] bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                      {currentCard.term}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTerm(currentCard.id);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[var(--accent)] cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>View in Glossary</span>
                    </button>
                  </div>

                  <div className="space-y-3 my-auto">
                    <p className="text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-100 font-medium">
                      {currentCard.definition}
                    </p>
                    {currentCard.onFieldTip && (
                      <div className="rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200/80 dark:border-orange-900/50 p-3 text-xs leading-relaxed text-slate-800 dark:text-orange-100">
                        <strong>On-Field Tip:</strong> {currentCard.onFieldTip}
                      </div>
                    )}
                  </div>

                  <div className="text-center text-xs text-slate-400 dark:text-slate-500">
                    Tap card to flip back
                  </div>
                </div>
              </div>
            </div>

            {/* Study Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={index === 0}
                  className="inline-flex items-center gap-1 px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMarkReview}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Review Again
                </button>
                <button
                  type="button"
                  onClick={handleMarkGotIt}
                  className="inline-flex items-center gap-1 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Got It</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )
      )}
    </section>
  );
}
