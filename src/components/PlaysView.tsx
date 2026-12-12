import { useState, useMemo, useEffect } from 'react';
import {
  Search,
  X,
  ChevronDown,
  ChevronUp,
  Link2,
  Check,
  ExternalLink,
  Target,
  RotateCcw,
  Film,
  Compass,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import {
  PLAY_SITUATIONS,
  SKILL_LEVELS,
  type GlossaryTerm,
  type PlayDiagram,
  type PlaySituation,
  type SetPlay,
  type SkillLevel,
} from '../types';
import { FieldPlaceholder } from './FieldPlaceholder';
import { InteractiveChalkboard } from './InteractiveChalkboard';

interface PlaysViewProps {
  plays: SetPlay[];
  terms: GlossaryTerm[];
  activePlayId: string | null;
  onSelectPlay: (playId: string) => void;
  onSelectTerm: (termId: string) => void;
}

const LEVEL_BADGE_CLASSES: Record<SkillLevel, string> = {
  Beginner: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  Intermediate: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  Advanced: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
};

type StackFilter = 'All' | 'Vertical Stack' | '3-2 / Split' | 'Horizontal';

const STACK_FILTERS: { id: StackFilter; label: string }[] = [
  { id: 'All', label: 'All Stacks' },
  { id: 'Vertical Stack', label: 'Vertical Stack' },
  { id: '3-2 / Split', label: '3-2 / Split' },
  { id: 'Horizontal', label: 'Horizontal' },
];

function matchesStackFilter(play: SetPlay, stack: StackFilter): boolean {
  if (stack === 'All') return true;
  if (play.situation === 'Defense') return false;
  const f = play.formation.toLowerCase();
  if (stack === 'Vertical Stack') return f.includes('vert');
  if (stack === '3-2 / Split') {
    return (
      f.includes('split') ||
      f.includes('side stack') ||
      f.includes('3-2') ||
      f.includes('32') ||
      f.includes('23')
    );
  }
  if (stack === 'Horizontal') {
    return f.includes('ho stack') || f.includes('horizontal');
  }
  return true;
}

function resolveDiagramSrc(diagramUrl: string): string {
  if (/^https?:\/\//i.test(diagramUrl)) return diagramUrl;
  return `./${diagramUrl.replace(/^\.?\//, '')}`;
}

function getPlayDiagrams(play: SetPlay): PlayDiagram[] {
  if (play.diagrams && play.diagrams.length > 0) {
    return play.diagrams.filter((d) => Boolean(d.url && d.url.trim()));
  }
  if (play.diagramUrl && play.diagramUrl.trim()) {
    return [{ label: 'Play Diagram', url: play.diagramUrl.trim() }];
  }
  return [];
}

export function PlaysView({
  plays,
  terms,
  activePlayId,
  onSelectPlay,
  onSelectTerm,
}: PlaysViewProps) {
  const [search, setSearch] = useState('');
  const [situation, setSituation] = useState<'All' | PlaySituation>('All');
  const [stack, setStack] = useState<StackFilter>('All');
  const [level, setLevel] = useState<'All' | SkillLevel>('All');
  const [showPhilosophy, setShowPhilosophy] = useState(false);
  const [philosophyTab, setPhilosophyTab] = useState<'offense' | 'defense'>('offense');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    return new Set(activePlayId ? [activePlayId] : plays[0]?.id ? [plays[0].id] : []);
  });
  const [activeDiagramIdx, setActiveDiagramIdx] = useState<Record<string, number>>({});
  const [diagramViewMode, setDiagramViewMode] = useState<Record<string, 'interactive' | 'static'>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  const termMap = useMemo(() => {
    const map = new Map<string, GlossaryTerm>();
    for (const t of terms) map.set(t.id, t);
    return map;
  }, [terms]);

  useEffect(() => {
    if (!activePlayId) return;
    const target = plays.find((p) => p.id === activePlayId);
    if (!target) return;

    setSearch('');
    setSituation('All');
    setStack('All');
    setLevel('All');
    if (target.situation === 'Defense') {
      setPhilosophyTab('defense');
    }
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(activePlayId);
      return next;
    });

    const timer = window.setTimeout(() => {
      const el = document.getElementById(`play-card-${activePlayId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activePlayId, plays]);

  useEffect(() => {
    if (situation === 'Defense') {
      setPhilosophyTab('defense');
    } else if (situation !== 'All') {
      setPhilosophyTab('offense');
    }
  }, [situation]);

  const filteredPlays = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plays.filter((p) => {
      if (situation !== 'All' && p.situation !== situation) return false;
      if (!matchesStackFilter(p, stack)) return false;
      if (level !== 'All' && p.level !== level) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.formation.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.setupHistory && p.setupHistory.toLowerCase().includes(q)) ||
        p.steps.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [plays, search, situation, stack, level]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCopyLink = async (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#play/${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      onSelectPlay(id);
    }
  };

  const hasActiveFilters =
    search.trim() !== '' || situation !== 'All' || stack !== 'All' || level !== 'All';

  return (
    <section aria-label="Set Plays" className="space-y-4">
      {/* Collapsible Playbook Philosophy Banner (Offense & Defense) */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 px-4 py-3 shadow-xs">
        <button
          type="button"
          onClick={() => setShowPhilosophy((v) => !v)}
          aria-expanded={showPhilosophy}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="text-xs sm:text-sm font-bold truncate">
              {philosophyTab === 'defense'
                ? 'Defensive Philosophy & Call Structure (2026)'
                : 'Playbook Philosophy: Offense & Defense'}
            </span>
          </div>
          {showPhilosophy ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {showPhilosophy && (
          <div className="mt-3 pt-3 border-t border-slate-800 space-y-3">
            <div className="inline-flex items-center gap-1 bg-slate-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPhilosophyTab('offense')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  philosophyTab === 'offense'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Offense Philosophy
              </button>
              <button
                type="button"
                onClick={() => setPhilosophyTab('defense')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  philosophyTab === 'defense'
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Defense Philosophy &amp; Calls
              </button>
            </div>

            {philosophyTab === 'offense' ? (
              <p className="text-xs leading-relaxed text-slate-300">
                A good play gets your team into motion with clear lanes, an immediate threat (often deep), and an easy counter (often under). Position off-handlers opposite the play side to keep defenders from poaching lanes—and remember: when defenses bracket or zone your opener, nothing is more reliable than <strong className="text-white">dump, swing</strong>.
              </p>
            ) : (
              <div className="space-y-3 text-xs text-slate-300">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 px-3 py-2 font-semibold text-white">
                    1. Slow down / stop disc movement
                  </div>
                  <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 px-3 py-2 font-semibold text-white">
                    2. Push offenses to their 2nd or 3rd look
                  </div>
                  <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 px-3 py-2 font-semibold text-white">
                    3. Counterattack quickly on a turn
                  </div>
                </div>

                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-2">
                  <div className="font-bold text-white">In-Game Call Structure</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 font-semibold">Coverage</span>
                    <span>+</span>
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 font-semibold">Downfield Stunt</span>
                    <span>+</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-semibold">Handler Stunt</span>
                    <span className="text-slate-400">→</span>
                    <code className="text-[11px] text-slate-200 bg-slate-800 px-2 py-0.5 rounded">
                      (Flat-)Forehand-Front-SagOpen-PressBreak
                    </code>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 font-semibold">Zone</span>
                    <span>+</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-semibold">Marking Scheme</span>
                    <span>+</span>
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 font-semibold">Secondary D</span>
                    <span className="text-slate-400">→</span>
                    <code className="text-[11px] text-slate-200 bg-slate-800 px-2 py-0.5 rounded">
                      Zone-TrapForehand-FireBackhand
                    </code>
                    <span className="text-[11px] text-slate-400">(shift on &ldquo;Fire&rdquo; or &ldquo;2&rdquo;)</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-slate-800/50 border border-slate-800 p-2.5">
                    <div className="font-bold text-white mb-1">Coverages</div>
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      Forehand · Backhand · Force Middle · Zone · 2-4-1
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-800/50 border border-slate-800 p-2.5">
                    <div className="font-bold text-white mb-1">Stunts</div>
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      Blood (no around) · Sag (lanes) · Press (tight reset) · Flat (no inside) · Trap (no around) · Fronting · Backing · Bracketing
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search & Filter Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plays, formations, or steps (e.g. Twist, Zipper, Dominator)..."
            aria-label="Search set plays"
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

        {/* Situation Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['All', ...PLAY_SITUATIONS] as const).map((sit) => {
            const active = situation === sit;
            return (
              <button
                key={sit}
                type="button"
                onClick={() => {
                  setSituation(sit);
                  if (sit === 'Defense') {
                    setStack('All');
                  }
                }}
                className={`shrink-0 px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {sit}
              </button>
            );
          })}
        </div>

        {/* Stack / Style Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-0.5">
            Stack:
          </span>
          {STACK_FILTERS.map((st) => {
            const active = stack === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStack(st.id);
                  if (st.id !== 'All' && situation === 'Defense') {
                    setSituation('All');
                  }
                }}
                className={`shrink-0 px-3 py-1 min-h-[34px] rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        {/* Level Pills + Count */}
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
              <strong className="text-slate-800 dark:text-slate-200">{filteredPlays.length}</strong>{' '}
              {filteredPlays.length === 1 ? 'play' : 'plays'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSituation('All');
                  setStack('All');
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
      </div>

      {/* Play Cards */}
      {filteredPlays.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No set plays match your filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSituation('All');
              setStack('All');
              setLevel('All');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Show All Plays
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPlays.map((play) => {
            const expanded = expandedIds.has(play.id);
            const isHighlighted = activePlayId === play.id;
            const playDiagrams = getPlayDiagrams(play);
            const currentIdx = Math.min(activeDiagramIdx[play.id] ?? 0, Math.max(0, playDiagrams.length - 1));
            const currentDiagram = playDiagrams[currentIdx];
            const imageKey = currentDiagram ? `${play.id}:${currentDiagram.url}` : '';
            const showChalkDiagram = Boolean(currentDiagram && !failedImages.has(imageKey));

            const filmList =
              play.filmExamples && play.filmExamples.length > 0
                ? play.filmExamples
                : play.videoUrl
                  ? [{ label: 'Watch Play Film', url: play.videoUrl }]
                  : [];

            return (
              <article
                key={play.id}
                id={`play-card-${play.id}`}
                className={`scroll-mt-20 rounded-2xl border bg-white dark:bg-slate-900 shadow-xs overflow-hidden transition-all ${
                  isHighlighted
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Clickable Summary Header */}
                <div className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleExpand(play.id)}
                      aria-expanded={expanded}
                      className="text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 mb-2">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[var(--accent)] text-white">
                          {play.situation}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {play.formation}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            LEVEL_BADGE_CLASSES[play.level]
                          }`}
                        >
                          {play.level}
                        </span>
                        {play.interactive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                            <Sparkles className="w-3 h-3" />
                            Interactive
                          </span>
                        )}
                        {playDiagrams.length > 0 && !play.interactive && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-500/10 text-teal-700 dark:text-teal-300">
                            {playDiagrams.length} {playDiagrams.length === 1 ? 'Diagram' : 'Diagrams'}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-[var(--accent)] transition-colors">
                        {play.name}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {play.summary}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(play.id)}
                        title="Copy deep link to this play"
                        aria-label={`Copy link to ${play.name}`}
                        className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {copiedId === play.id ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Link2 className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExpand(play.id)}
                        aria-label={expanded ? 'Collapse play details' : 'Expand play details'}
                        className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {expanded ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Play Details */}
                {expanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800 p-4 sm:p-5 bg-slate-50/70 dark:bg-slate-950/40 space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      {/* Chalkboard Diagram Viewer + Film Clips */}
                      <div className="lg:col-span-5 space-y-3">
                        {play.interactive && showChalkDiagram && (
                          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 w-full">
                            <button
                              type="button"
                              onClick={() =>
                                setDiagramViewMode((prev) => ({ ...prev, [play.id]: 'interactive' }))
                              }
                              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                (diagramViewMode[play.id] ?? 'interactive') === 'interactive'
                                  ? 'bg-slate-900 dark:bg-[var(--accent)] text-white shadow-xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Interactive Chalkboard
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFailedImages((prev) => {
                                  const next = new Set(prev);
                                  for (const k of prev) {
                                    if (k.startsWith(`${play.id}:`)) next.delete(k);
                                  }
                                  return next;
                                });
                                setDiagramViewMode((prev) => ({ ...prev, [play.id]: 'static' }));
                              }}
                              className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                diagramViewMode[play.id] === 'static'
                                  ? 'bg-slate-900 dark:bg-[var(--accent)] text-white shadow-xs'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              Static PNGs ({playDiagrams.length})
                            </button>
                          </div>
                        )}

                        {play.interactive && (diagramViewMode[play.id] ?? 'interactive') === 'interactive' ? (
                          <InteractiveChalkboard
                            playId={play.id}
                            playName={play.name}
                            spec={play.interactive}
                          />
                        ) : showChalkDiagram && currentDiagram ? (
                          <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-sm">
                            {/* Multi-diagram switcher tabs */}
                            {playDiagrams.length > 1 && (
                              <div className="px-2.5 py-2 bg-slate-950/80 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                                {playDiagrams.map((diag, idx) => {
                                  const selected = idx === currentIdx;
                                  return (
                                    <button
                                      key={diag.url}
                                      type="button"
                                      onClick={() =>
                                        setActiveDiagramIdx((prev) => ({
                                          ...prev,
                                          [play.id]: idx,
                                        }))
                                      }
                                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                        selected
                                          ? 'bg-[var(--accent)] text-white'
                                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                      }`}
                                    >
                                      {diag.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {/* Chalkboard Ultimate Field Canvas */}
                            <div
                              className="relative mx-auto w-full py-2 overflow-hidden"
                              style={{
                                background:
                                  'radial-gradient(ellipse at 50% 40%, #1e293b 0%, #131c2e 65%, #0c1322 100%)',
                              }}
                            >
                              {/* Subtle matte chalkboard dust grain */}
                              <svg
                                className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.08] mix-blend-screen"
                                aria-hidden="true"
                              >
                                <filter id={`chalk-grain-${play.id}`}>
                                  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
                                </filter>
                                <rect width="100%" height="100%" filter={`url(#chalk-grain-${play.id})`} />
                              </svg>

                              <img
                                src={resolveDiagramSrc(currentDiagram.url)}
                                alt={`${play.name} — ${currentDiagram.label}`}
                                onError={() =>
                                  setFailedImages((prev) => new Set(prev).add(imageKey))
                                }
                                className="relative z-10 w-full max-w-[320px] h-auto block mx-auto"
                              />
                            </div>

                            <div className="px-3 py-1.5 bg-slate-950/90 border-t border-slate-800 text-[11px] text-slate-300 flex items-center justify-between gap-2">
                              <span className="font-semibold text-white">{currentDiagram.label}</span>
                              <span className="text-slate-400">
                                {play.situation === 'Defense' ? 'Offense Attacks ↑' : 'Attacking ↑'}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <FieldPlaceholder
                            formation={play.formation}
                            situation={play.situation}
                          />
                        )}

                        {/* Game Film Examples */}
                        {filmList.length > 0 && (
                          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              <Film className="w-3.5 h-3.5 text-[var(--accent)]" />
                              <span>Game Film Examples</span>
                            </div>
                            <div className="space-y-1.5">
                              {filmList.map((clip, idx) => (
                                <a
                                  key={idx}
                                  href={clip.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                                >
                                  <span className="truncate">{clip.label}</span>
                                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Playbook Breakdown Sections */}
                      <div className="lg:col-span-7 space-y-4">
                        {play.setupHistory && (
                          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                              Setup &amp; History
                            </div>
                            <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                              {play.setupHistory}
                            </p>
                          </div>
                        )}

                        <div>
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                            Action &amp; Progression
                          </h4>
                          <ol className="space-y-2">
                            {play.steps.map((step, idx) => (
                              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200">
                                <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--accent)] text-white text-xs font-extrabold flex items-center justify-center mt-0.5">
                                  {idx + 1}
                                </span>
                                <span className="leading-relaxed">{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        {play.whenToUse && play.whenToUse.length > 0 && (
                          <div className="rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-900/50 p-3.5 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                              <Compass className="w-4 h-4" />
                              <span>When to Use</span>
                            </div>
                            <ul className="space-y-1 text-xs leading-relaxed text-slate-800 dark:text-sky-100 list-disc pl-4">
                              {play.whenToUse.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {play.variations && play.variations.length > 0 && (
                          <div className="rounded-xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-900/50 p-3.5 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                              <Sparkles className="w-4 h-4" />
                              <span>Variations &amp; Reads</span>
                            </div>
                            <ul className="space-y-1 text-xs leading-relaxed text-slate-800 dark:text-purple-100 list-disc pl-4">
                              {play.variations.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {play.coachingKeys.length > 0 && (
                          <div className="rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-900/50 p-3.5 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                              <Target className="w-4 h-4" />
                              <span>Coaching Keys</span>
                            </div>
                            <ul className="space-y-1 text-xs leading-relaxed text-slate-800 dark:text-orange-100 list-disc pl-4">
                              {play.coachingKeys.map((keyItem, idx) => (
                                <li key={idx}>{keyItem}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Related Glossary Terms */}
                    {play.relatedTerms.length > 0 && (
                      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">
                          Vocab &amp; Glossary:
                        </span>
                        {play.relatedTerms.map((termId) => {
                          const termObj = termMap.get(termId);
                          if (!termObj) return null;
                          return (
                            <button
                              key={termId}
                              type="button"
                              onClick={() => onSelectTerm(termId)}
                              className="px-2.5 py-1 min-h-[32px] rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                            >
                              {termObj.term} →
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
