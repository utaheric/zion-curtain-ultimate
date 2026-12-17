import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Link2,
  Check,
  ExternalLink,
  Target,
  RotateCcw,
  Film,
  Compass,
  Sparkles,
  BookOpen,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import {
  PLAY_SITUATIONS,
  type GlossaryTerm,
  type PlaySituation,
  type SetPlay,
} from '../types';
import { FieldPlaceholder } from './FieldPlaceholder';
import { InteractiveChalkboard } from './InteractiveChalkboard';

interface PlaysViewProps {
  plays: SetPlay[];
  terms: GlossaryTerm[];
  activePlayId: string | null;
  onSelectPlay: (playId: string) => void;
  onClosePlay: () => void;
  onSelectTerm: (termId: string) => void;
}

type StackFilter = 'All' | 'Vertical Stack' | '3-2 / Split' | 'Horizontal';
type PlayFocusFilter = 'All' | 'Deep Shot' | 'Under / Iso' | 'Has Counters' | 'Game Film';
type DetailTab = 'steps' | 'reads' | 'film';

const SITUATION_SHORT_LABELS: Record<'All' | PlaySituation, string> = {
  All: 'All',
  'Pull Play': 'Pull',
  'Midfield Offense': 'Midfield',
  Endzone: 'Endzone',
  'Zone Offense': 'Zone',
  Defense: 'Defense',
};

const STACK_FILTERS: { id: StackFilter; label: string; shortLabel: string }[] = [
  { id: 'All', label: 'All Stacks', shortLabel: 'All' },
  { id: 'Vertical Stack', label: 'Vertical Stack', shortLabel: 'Vert' },
  { id: '3-2 / Split', label: '3-2 / Split', shortLabel: '3-2' },
  { id: 'Horizontal', label: 'Horizontal', shortLabel: 'Ho' },
];

const FOCUS_FILTERS: { id: PlayFocusFilter; label: string; shortLabel: string }[] = [
  { id: 'All', label: 'All Focuses', shortLabel: 'All' },
  { id: 'Deep Shot', label: 'Deep Shot', shortLabel: 'Deep' },
  { id: 'Under / Iso', label: 'Under / Iso', shortLabel: 'Under' },
  { id: 'Has Counters', label: 'Has Counters', shortLabel: 'Counters' },
  { id: 'Game Film', label: 'Game Film', shortLabel: 'Film' },
];

const DEEP_SHOT_PLAY_IDS = new Set([
  'rope-a-dope',
  'wizards-quest',
  '32-twist',
  'reverse-flood',
  'zipper',
  'jet-sweep',
]);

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

function matchesFocusFilter(play: SetPlay, focus: PlayFocusFilter): boolean {
  if (focus === 'All') return true;
  if (focus === 'Has Counters') {
    return Boolean(play.interactive?.counters && play.interactive.counters.length > 0);
  }
  if (focus === 'Game Film') {
    return Boolean((play.filmExamples && play.filmExamples.length > 0) || play.videoUrl);
  }
  if (play.situation === 'Defense') return false;
  if (focus === 'Deep Shot') {
    return play.focus ? play.focus === 'deep' : DEEP_SHOT_PLAY_IDS.has(play.id);
  }
  if (focus === 'Under / Iso') {
    return play.focus ? play.focus === 'under' : !DEEP_SHOT_PLAY_IDS.has(play.id);
  }
  return true;
}

function PlayDiagramFallback({
  playName,
  formation,
  situation,
  diagramUrl,
  diagramAlt,
}: {
  playName: string;
  formation: string;
  situation: string;
  diagramUrl?: string;
  diagramAlt?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (diagramUrl && !imgFailed) {
    return (
      <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-sm">
        <img
          src={diagramUrl}
          alt={diagramAlt || `${playName} diagram`}
          onError={() => setImgFailed(true)}
          className="w-full h-auto block object-contain bg-slate-950"
        />
      </div>
    );
  }

  return <FieldPlaceholder formation={formation} situation={situation} />;
}

export function PlaysView({
  plays,
  terms,
  activePlayId,
  onSelectPlay,
  onClosePlay,
  onSelectTerm,
}: PlaysViewProps) {
  const [search, setSearch] = useState('');
  const [situation, setSituation] = useState<'All' | PlaySituation>('All');
  const [stack, setStack] = useState<StackFilter>('All');
  const [focus, setFocus] = useState<PlayFocusFilter>('All');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showPhilosophy, setShowPhilosophy] = useState(false);
  const [philosophyTab, setPhilosophyTab] = useState<'offense' | 'defense'>('offense');
  const [detailTab, setDetailTab] = useState<DetailTab>('steps');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; ignore: boolean } | null>(null);
  const playsRef = useRef(plays);
  playsRef.current = plays;

  const termMap = useMemo(() => {
    const map = new Map<string, GlossaryTerm>();
    for (const t of terms) map.set(t.id, t);
    return map;
  }, [terms]);

  const availableSituations = useMemo(
    () => PLAY_SITUATIONS.filter((sit) => plays.some((p) => p.situation === sit)),
    [plays],
  );

  const activePlay = useMemo(
    () => (activePlayId ? plays.find((p) => p.id === activePlayId) ?? null : null),
    [plays, activePlayId],
  );

  useEffect(() => {
    if (!activePlayId) return;
    const target = playsRef.current.find((p) => p.id === activePlayId);
    if (!target) return;

    setDetailTab('steps');
    if (target.situation === 'Defense') {
      setPhilosophyTab('defense');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePlayId]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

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
      if (!matchesFocusFilter(p, focus)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.formation.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        (p.setupHistory && p.setupHistory.toLowerCase().includes(q)) ||
        p.steps.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [plays, search, situation, stack, focus]);

  const handleCopyLink = async (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#play/${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      onSelectPlay(id);
    }
  };

  const resetAllFilters = () => {
    setSearch('');
    setSituation('All');
    setStack('All');
    setFocus('All');
  };

  const extraFilterCount = (stack !== 'All' ? 1 : 0) + (focus !== 'All' ? 1 : 0);
  const hasActiveFilters =
    search.trim() !== '' || situation !== 'All' || stack !== 'All' || focus !== 'All';

  // MODE A: Dedicated Play Detail Screen
  if (activePlay) {
    const navList = filteredPlays.some((p) => p.id === activePlay.id) ? filteredPlays : plays;
    const navIdx = navList.findIndex((p) => p.id === activePlay.id);
    const prevPlay = navIdx > 0 ? navList[navIdx - 1] : null;
    const nextPlay = navIdx >= 0 && navIdx < navList.length - 1 ? navList[navIdx + 1] : null;

    const filmList =
      activePlay.filmExamples && activePlay.filmExamples.length > 0
        ? activePlay.filmExamples
        : activePlay.videoUrl
          ? [{ label: 'Watch Play Film', url: activePlay.videoUrl }]
          : [];

    const hasReads = Boolean(
      activePlay.setupHistory ||
        (activePlay.whenToUse && activePlay.whenToUse.length > 0) ||
        (activePlay.variations && activePlay.variations.length > 0) ||
        activePlay.relatedTerms.some((id) => termMap.has(id)),
    );

    const effectiveTab: DetailTab =
      detailTab === 'film' && filmList.length === 0
        ? 'steps'
        : detailTab === 'reads' && !hasReads
          ? 'steps'
          : detailTab;

    const counterCount = activePlay.interactive?.counters?.length ?? 0;
    const fallbackDiagram = activePlay.diagrams?.[0];
    const fallbackDiagramUrl = activePlay.diagramUrl || fallbackDiagram?.url;
    const availableTabs: DetailTab[] = [
      'steps',
      ...(hasReads ? (['reads'] as const) : []),
      ...(filmList.length > 0 ? (['film'] as const) : []),
    ];

    const handleTabKeyDown = (e: React.KeyboardEvent, currentTab: DetailTab) => {
      const idx = availableTabs.indexOf(currentTab);
      if (idx === -1) return;
      let nextIdx: number | null = null;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % availableTabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + availableTabs.length) % availableTabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = availableTabs.length - 1;
      if (nextIdx === null) return;
      e.preventDefault();
      const nextTab = availableTabs[nextIdx];
      setDetailTab(nextTab);
      document.getElementById(`play-tab-${nextTab}`)?.focus();
    };

    const handlePlayTouchStart = (e: React.TouchEvent<HTMLElement>) => {
      if (e.touches.length !== 1) {
        swipeStartRef.current = null;
        return;
      }
      const target = e.target instanceof Element ? e.target : null;
      const ignore = Boolean(target?.closest('input, textarea, select, [role="slider"]'));
      swipeStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        ignore,
      };
    };

    const handlePlayTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      if (!start || start.ignore || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) < 64 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
      if (dx < 0 && nextPlay) {
        onSelectPlay(nextPlay.id);
      } else if (dx > 0 && prevPlay) {
        onSelectPlay(prevPlay.id);
      }
    };

    return (
      <section
        aria-label={activePlay.name}
        className="space-y-3.5"
        onTouchStart={handlePlayTouchStart}
        onTouchEnd={handlePlayTouchEnd}
        onTouchCancel={() => {
          swipeStartRef.current = null;
        }}
      >
        {/* Top Play Detail Navigation Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClosePlay}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Plays</span>
          </button>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                disabled={!prevPlay}
                onClick={() => prevPlay && onSelectPlay(prevPlay.id)}
                title={prevPlay ? `Previous: ${prevPlay.name}` : 'First play'}
                aria-label={prevPlay ? `Previous play: ${prevPlay.name}` : 'No previous play'}
                className="p-2 min-h-[40px] min-w-[38px] inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-default cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums border-x border-slate-200 dark:border-slate-700">
                {navIdx + 1} / {navList.length}
              </span>
              <button
                type="button"
                disabled={!nextPlay}
                onClick={() => nextPlay && onSelectPlay(nextPlay.id)}
                title={nextPlay ? `Next: ${nextPlay.name}` : 'Last play'}
                aria-label={nextPlay ? `Next play: ${nextPlay.name}` : 'No next play'}
                className="p-2 min-h-[40px] min-w-[38px] inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-default cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleCopyLink(activePlay.id)}
              title="Copy direct link to this play"
              aria-label={`Copy link to ${activePlay.name}`}
              className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
            >
              {copiedId === activePlay.id ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact Play Header */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[var(--accent)] text-white">
              {activePlay.situation}
            </span>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {activePlay.formation}
            </span>
            {counterCount > 0 && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                {counterCount} {counterCount === 1 ? 'Counter' : 'Counters'}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {activePlay.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {activePlay.summary}
          </p>
        </div>

        {/* Chalkboard + Tabbed Play Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-16">
            {activePlay.interactive ? (
              <InteractiveChalkboard
                key={activePlay.id}
                playId={activePlay.id}
                playName={activePlay.name}
                spec={activePlay.interactive}
              />
            ) : (
              <PlayDiagramFallback
                key={`${activePlay.id}-${fallbackDiagramUrl ?? 'placeholder'}`}
                playName={activePlay.name}
                formation={activePlay.formation}
                situation={activePlay.situation}
                diagramUrl={fallbackDiagramUrl}
                diagramAlt={fallbackDiagram?.label ? `${activePlay.name} — ${fallbackDiagram.label}` : undefined}
              />
            )}
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            {/* Breakdown Tabs */}
            <div
              role="tablist"
              aria-label="Play breakdown sections"
              className="flex items-center gap-1 p-1.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                id="play-tab-steps"
                role="tab"
                aria-selected={effectiveTab === 'steps'}
                aria-controls="play-tabpanel-steps"
                tabIndex={effectiveTab === 'steps' ? 0 : -1}
                onClick={() => setDetailTab('steps')}
                onKeyDown={(e) => handleTabKeyDown(e, 'steps')}
                className={`flex-1 px-3 py-2 min-h-[38px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  effectiveTab === 'steps'
                    ? 'bg-white dark:bg-slate-900 text-[var(--accent)] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Steps &amp; Keys
              </button>

              {hasReads && (
                <button
                  type="button"
                  id="play-tab-reads"
                  role="tab"
                  aria-selected={effectiveTab === 'reads'}
                  aria-controls="play-tabpanel-reads"
                  tabIndex={effectiveTab === 'reads' ? 0 : -1}
                  onClick={() => setDetailTab('reads')}
                  onKeyDown={(e) => handleTabKeyDown(e, 'reads')}
                  className={`flex-1 px-3 py-2 min-h-[38px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    effectiveTab === 'reads'
                      ? 'bg-white dark:bg-slate-900 text-[var(--accent)] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Reads &amp; Setup
                </button>
              )}

              {filmList.length > 0 && (
                <button
                  type="button"
                  id="play-tab-film"
                  role="tab"
                  aria-selected={effectiveTab === 'film'}
                  aria-controls="play-tabpanel-film"
                  tabIndex={effectiveTab === 'film' ? 0 : -1}
                  onClick={() => setDetailTab('film')}
                  onKeyDown={(e) => handleTabKeyDown(e, 'film')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    effectiveTab === 'film'
                      ? 'bg-white dark:bg-slate-900 text-[var(--accent)] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Film ({filmList.length})</span>
                </button>
              )}
            </div>

            {/* Active Tab Panel */}
            <div
              role="tabpanel"
              id={`play-tabpanel-${effectiveTab}`}
              aria-labelledby={`play-tab-${effectiveTab}`}
              tabIndex={0}
              className="p-4 space-y-4 focus:outline-none"
            >
              {effectiveTab === 'steps' && (
                <>
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                      Action &amp; Progression
                    </h2>
                    <ol className="space-y-2.5">
                      {activePlay.steps.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200"
                        >
                          <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--accent)] text-white text-xs font-extrabold flex items-center justify-center mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {activePlay.coachingKeys.length > 0 && (
                    <div className="rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-900/50 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                        <Target className="w-4 h-4" />
                        <span>Coaching Keys</span>
                      </div>
                      <ul className="space-y-1.5 text-xs leading-relaxed text-slate-800 dark:text-orange-100 list-disc pl-4">
                        {activePlay.coachingKeys.map((keyItem, idx) => (
                          <li key={idx}>{keyItem}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}

              {effectiveTab === 'reads' && (
                <div className="space-y-3.5">
                  {activePlay.whenToUse && activePlay.whenToUse.length > 0 && (
                    <div className="rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-900/50 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                        <Compass className="w-4 h-4" />
                        <span>When to Use</span>
                      </div>
                      <ul className="space-y-1 text-xs leading-relaxed text-slate-800 dark:text-sky-100 list-disc pl-4">
                        {activePlay.whenToUse.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activePlay.variations && activePlay.variations.length > 0 && (
                    <div className="rounded-xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-900/50 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                        <Sparkles className="w-4 h-4" />
                        <span>Variations &amp; Reads</span>
                      </div>
                      <ul className="space-y-1 text-xs leading-relaxed text-slate-800 dark:text-purple-100 list-disc pl-4">
                        {activePlay.variations.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activePlay.setupHistory && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 p-3.5">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        Setup &amp; History
                      </div>
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {activePlay.setupHistory}
                      </p>
                    </div>
                  )}

                  {activePlay.relatedTerms.some((id) => termMap.has(id)) && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">
                        Vocab &amp; Glossary:
                      </span>
                      {activePlay.relatedTerms.map((termId) => {
                        const termObj = termMap.get(termId);
                        if (!termObj) return null;
                        return (
                          <button
                            key={termId}
                            type="button"
                            onClick={() => onSelectTerm(termId)}
                            className="px-2.5 py-1 min-h-[32px] rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                          >
                            {termObj.term} →
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {effectiveTab === 'film' && filmList.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Game Film Examples
                  </div>
                  <div className="space-y-2">
                    {filmList.map((clip, idx) => (
                      <a
                        key={idx}
                        href={clip.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                      >
                        <span className="truncate">{clip.label}</span>
                        <ExternalLink className="w-4 h-4 shrink-0 text-[var(--accent)]" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // MODE B: Playbook Index Screen
  return (
    <section aria-label="Set Plays" className="space-y-4">
      {activePlayId && !activePlay && plays.length > 0 && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="truncate">
              Play &ldquo;{activePlayId}&rdquo; was not found. Showing all plays.
            </span>
          </div>
          <button
            type="button"
            onClick={onClosePlay}
            aria-label="Dismiss missing play notice"
            className="shrink-0 p-1 rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-900/50 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
                    <code className="text-[11px] text-slate-200 bg-slate-800 px-2 py-0.5 rounded break-all sm:break-normal max-w-full">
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
                    <code className="text-[11px] text-slate-200 bg-slate-800 px-2 py-0.5 rounded break-all sm:break-normal max-w-full">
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2.5 sm:p-4 shadow-xs space-y-2 sm:space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plays, formations, or steps (e.g. Twist, Zipper, Dominator)..."
            aria-label="Search set plays"
            className="w-full pl-9 pr-9 py-2 min-h-[40px] sm:min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Situation Pills (non-empty only) */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {(['All', ...availableSituations] as const).map((sit) => {
            const active = situation === sit;
            return (
              <button
                key={sit}
                type="button"
                onClick={() => {
                  setSituation(sit);
                  if (sit === 'Defense') {
                    setStack('All');
                    if (focus === 'Deep Shot' || focus === 'Under / Iso') {
                      setFocus('All');
                    }
                  }
                }}
                className={`px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[34px] rounded-full text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span className="sm:hidden">{SITUATION_SHORT_LABELS[sit]}</span>
                <span className="hidden sm:inline">{sit}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile-only compact Filters toggle + live count */}
        <div className="flex sm:hidden items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            aria-expanded={showMobileFilters}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
              showMobileFilters || extraFilterCount > 0
                ? 'border-[var(--accent)] bg-orange-500/10 text-[var(--accent)]'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{extraFilterCount > 0 ? `Filters (${extraFilterCount})` : 'Filters'}</span>
            {showMobileFilters ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="text-slate-800 dark:text-slate-200">{filteredPlays.length}</strong>{' '}
              {filteredPlays.length === 1 ? 'play' : 'plays'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Stack & Focus Filters (collapsible on mobile, always open on sm+) */}
        <div className={showMobileFilters ? 'space-y-2 pt-0.5' : 'hidden sm:block space-y-2.5'}>
          {/* Stack / Style Pills */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            <span className="shrink-0 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-0.5">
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
                  className={`px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[34px] rounded-full text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className="sm:hidden">{st.shortLabel}</span>
                  <span className="hidden sm:inline">{st.label}</span>
                </button>
              );
            })}
          </div>

          {/* Focus Pills + Count */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
              <span className="shrink-0 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-0.5">
                Focus:
              </span>
              {FOCUS_FILTERS.map((f) => {
                const active = focus === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFocus(f.id);
                      if ((f.id === 'Deep Shot' || f.id === 'Under / Iso') && situation === 'Defense') {
                        setSituation('All');
                      }
                    }}
                    className={`px-2.5 sm:px-2.5 py-1.5 min-h-[36px] sm:min-h-[34px] rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-orange-500/10 text-[var(--accent)]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="sm:hidden">{f.shortLabel}</span>
                    <span className="hidden sm:inline">{f.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                <strong className="text-slate-800 dark:text-slate-200">{filteredPlays.length}</strong>{' '}
                {filteredPlays.length === 1 ? 'play' : 'plays'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 text-[var(--accent)] font-semibold hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Playbook Index Cards Grid */}
      {filteredPlays.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No set plays match your filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Show All Plays
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredPlays.map((play) => {
            const counterCount = play.interactive?.counters?.length ?? 0;
            const filmCount = play.filmExamples?.length ?? (play.videoUrl ? 1 : 0);

            return (
              <button
                key={play.id}
                type="button"
                onClick={() => onSelectPlay(play.id)}
                className="group text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs hover:border-[var(--accent)] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[var(--accent)] text-white">
                      {play.situation}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {play.formation}
                    </span>
                    {counterCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        {counterCount} {counterCount === 1 ? 'Counter' : 'Counters'}
                      </span>
                    )}
                    {filmCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        <Film className="w-3 h-3 text-[var(--accent)]" />
                        {filmCount}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-[var(--accent)] transition-colors">
                      {play.name}
                    </h3>
                    <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                  {play.summary}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
