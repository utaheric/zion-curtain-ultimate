import { useState, useEffect, useRef, useMemo, useId } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  RotateCcw,
  Repeat,
  FlipHorizontal2,
  Shield,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Users,
  X,
} from 'lucide-react';
import type {
  ChalkArrowColor,
  ChalkZoneColor,
  InteractiveCounter,
  InteractivePlaySpec,
  InteractivePlayer,
  InteractivePlayerRoute,
  InteractiveShiftState,
  InteractiveZone,
} from '../types';

interface InteractiveChalkboardProps {
  playId: string;
  playName: string;
  spec: InteractivePlaySpec;
}

const CANVAS_W = 428;
const CANVAS_H = 760;
const FIELD_BG_URL = './diagrams/chalkboard-field.jpg';

const ARROW_HEX: Record<ChalkArrowColor, string> = {
  cyan: '#36c4cc',
  gold: '#e8cf38',
  magenta: '#d946a8',
  sky: '#56bdf4',
  green: '#34d399',
};

const ZONE_HEX: Record<ChalkZoneColor, string> = {
  red: '#ef5350',
  green: '#34d399',
  blue: '#60a5fa',
  yellow: '#facc15',
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function mirrorX(x: number, mirrored: boolean): number {
  return mirrored ? CANVAS_W - x : x;
}

function mirrorFacing(facing: number, mirrored: boolean): number {
  return mirrored ? 180 - facing : facing;
}

function evalBezier(pts: [number, number][], u: number): [number, number] {
  if (pts.length === 0) return [0, 0];
  if (pts.length === 1) return pts[0];
  if (pts.length === 2) {
    return [
      pts[0][0] + (pts[1][0] - pts[0][0]) * u,
      pts[0][1] + (pts[1][1] - pts[0][1]) * u,
    ];
  }
  if (pts.length === 3) {
    const mt = 1 - u;
    return [
      mt * mt * pts[0][0] + 2 * mt * u * pts[1][0] + u * u * pts[2][0],
      mt * mt * pts[0][1] + 2 * mt * u * pts[1][1] + u * u * pts[2][1],
    ];
  }
  const mt = 1 - u;
  return [
    mt ** 3 * pts[0][0] +
      3 * mt * mt * u * pts[1][0] +
      3 * mt * u * u * pts[2][0] +
      u ** 3 * pts[3][0],
    mt ** 3 * pts[0][1] +
      3 * mt * mt * u * pts[1][1] +
      3 * mt * u * u * pts[2][1] +
      u ** 3 * pts[3][1],
  ];
}

function evalPolyline(pts: [number, number][], u: number): [number, number] {
  if (pts.length === 0) return [0, 0];
  if (pts.length === 1) return pts[0];
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLengths.push(len);
    total += len;
  }
  if (total === 0) return pts[0];
  let dist = clamp01(u) * total;
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (dist <= len || i === segLengths.length - 1) {
      const localU = len === 0 ? 0 : clamp01(dist / len);
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * localU,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * localU,
      ];
    }
    dist -= len;
  }
  return pts[pts.length - 1];
}

function evalCurve(
  curve: 'bezier' | 'polyline',
  pts: [number, number][],
  u: number,
): [number, number] {
  return curve === 'polyline' ? evalPolyline(pts, u) : evalBezier(pts, u);
}

function buildRoutePath(route: InteractivePlayerRoute, mirrored: boolean): string {
  const pts = route.points.map(([x, y]): [number, number] => [mirrorX(x, mirrored), y]);
  if (pts.length < 2) return '';
  if (route.curve === 'polyline' || pts.length === 2) {
    return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  }
  if (pts.length === 3) {
    return `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} Q ${pts[1][0].toFixed(1)} ${pts[1][1].toFixed(1)} ${pts[2][0].toFixed(1)} ${pts[2][1].toFixed(1)}`;
  }
  return `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} C ${pts[1][0].toFixed(1)} ${pts[1][1].toFixed(1)} ${pts[2][0].toFixed(1)} ${pts[2][1].toFixed(1)} ${pts[3][0].toFixed(1)} ${pts[3][1].toFixed(1)}`;
}

function getDiscRestPosition(
  shift: InteractiveShiftState,
  players: InteractivePlayer[],
): [number, number] {
  if (shift.discPos) return shift.discPos;
  const holder = players.find((p) => p.id === shift.discHolderId) ?? players[0];
  if (!holder) return [CANVAS_W / 2, 600];
  const ov = shift.playerOverrides?.[holder.id];
  const hx = ov ? ov.x : holder.x;
  const hy = ov ? ov.y : holder.y;
  const side = shift.discSide ?? 'left';
  const offset = 28;
  if (side === 'right') return [hx + offset, hy + 2];
  if (side === 'top') return [hx, hy - offset];
  if (side === 'bottom') return [hx, hy + offset];
  return [hx - offset, hy + 2];
}

function mergeCounterWithShift(
  baseShift: InteractiveShiftState,
  counter: InteractiveCounter | null,
): InteractiveShiftState {
  if (!counter) return baseShift;
  return {
    id: counter.id,
    label: counter.label,
    mirrorLabel: counter.mirrorLabel,
    note: counter.note,
    mirrorNote: counter.mirrorNote,
    discHolderId: counter.discHolderId ?? baseShift.discHolderId,
    discSide: counter.discSide ?? baseShift.discSide,
    discPos:
      counter.discPos !== undefined
        ? counter.discPos
        : counter.discHolderId
          ? undefined
          : baseShift.discPos,
    playerOverrides: counter.playerOverrides ?? baseShift.playerOverrides,
    defenders: counter.defenders ?? baseShift.defenders,
    zones: baseShift.zones,
    discThrow: counter.discThrow !== undefined ? counter.discThrow : null,
    routeOverrides: counter.routeOverrides,
    beats: counter.beats,
  };
}

interface MorphSnapshot {
  disc: [number, number];
  players: Record<string, [number, number]>;
  defenders: Record<string, { x: number; y: number; facing: number }>;
}

function buildShiftSnapshot(
  shift: InteractiveShiftState,
  players: InteractivePlayer[],
): MorphSnapshot {
  const playerMap: Record<string, [number, number]> = {};
  for (const p of players) {
    const ov = shift.playerOverrides?.[p.id];
    playerMap[p.id] = [ov ? ov.x : p.x, ov ? ov.y : p.y];
  }
  const defMap: Record<string, { x: number; y: number; facing: number }> = {};
  for (const d of shift.defenders) {
    defMap[d.id] = { x: d.x, y: d.y, facing: d.facing };
  }
  return {
    disc: getDiscRestPosition(shift, players),
    players: playerMap,
    defenders: defMap,
  };
}

type SpotlightTarget = { kind: 'offense' | 'defense'; id: string } | null;

let fieldHintDismissed = false;

export function InteractiveChalkboard({
  playId,
  playName,
  spec,
}: InteractiveChalkboardProps) {
  const uid = useId().replace(/:/g, '');
  const shifts = spec.shifts;
  const counters = useMemo(() => spec.counters ?? [], [spec.counters]);
  const primaryShift = shifts[0];

  const hasRoutes = useMemo(
    () =>
      spec.players.some((p) => Boolean(p.route)) ||
      shifts.some((s) => Boolean(s.routeOverrides && Object.values(s.routeOverrides).some(Boolean))) ||
      counters.some((c) => Object.values(c.routeOverrides).some(Boolean)),
    [spec.players, shifts, counters],
  );
  const durationMs = spec.durationMs ?? 4600;

  const [mirrored, setMirrored] = useState(false);
  const [showDefense, setShowDefense] = useState(
    spec.mode === 'defense' ? true : (spec.defaultShowDefense ?? true),
  );
  const effectiveShowDefense = spec.mode === 'defense' ? true : showDefense;
  const [shiftIdx, setShiftIdx] = useState(0);
  const [counterIdx, setCounterIdx] = useState<number | null>(null);
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1>(1);
  const [spotlight, setSpotlight] = useState<SpotlightTarget>(null);
  const [showSpotlightChips, setShowSpotlightChips] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(fieldHintDismissed);

  const dismissFieldHint = () => {
    fieldHintDismissed = true;
    setHintDismissed(true);
  };

  // Morph interpolation state between defensive swing shifts / counters
  const initialSnap = useMemo(
    () => buildShiftSnapshot(primaryShift, spec.players),
    [primaryShift, spec.players],
  );
  const [morphSnap, setMorphSnap] = useState<MorphSnapshot>(initialSnap);
  const morphSnapRef = useRef<MorphSnapshot>(initialSnap);
  const morphRafRef = useRef<number | null>(null);
  const morphGenRef = useRef(0);
  const activePlayIdRef = useRef(playId);
  activePlayIdRef.current = playId;
  const playRafRef = useRef<number | null>(null);
  const handleTogglePlayRef = useRef<() => void>(() => {});

  const updateT = (next: number) => {
    tRef.current = next;
    setT(next);
  };

  const activeShift = shifts[shiftIdx] ?? primaryShift;
  const activeCounter = counterIdx !== null ? counters[counterIdx] ?? null : null;
  const effectiveShift = useMemo(
    () => (activeCounter ? mergeCounterWithShift(primaryShift, activeCounter) : activeShift),
    [activeCounter, primaryShift, activeShift],
  );
  const isBaseShift = shiftIdx === 0 && counterIdx === null;
  const shiftIsPlayable = isBaseShift || Boolean(effectiveShift.routeOverrides);
  const activeBeatsList = effectiveShift.beats ?? spec.beats;

  // Reset chalkboard state cleanly and cancel any in-flight animations on play change
  useEffect(() => {
    morphGenRef.current += 1;
    if (morphRafRef.current !== null) {
      cancelAnimationFrame(morphRafRef.current);
      morphRafRef.current = null;
    }
    if (playRafRef.current !== null) {
      cancelAnimationFrame(playRafRef.current);
      playRafRef.current = null;
    }
    const snap = buildShiftSnapshot(shifts[0], spec.players);
    morphSnapRef.current = snap;
    setMorphSnap(snap);
    setShowDefense(spec.mode === 'defense' ? true : (spec.defaultShowDefense ?? true));
    setShiftIdx(0);
    setCounterIdx(null);
    updateT(0);
    setPlaying(false);
    setSpotlight(null);
    setShowSpotlightChips(false);
  }, [playId, shifts, spec.players, spec.mode, spec.defaultShowDefense]);

  // Playback loop (timeline 0 -> 1)
  useEffect(() => {
    if (!playing) {
      if (playRafRef.current !== null) {
        cancelAnimationFrame(playRafRef.current);
        playRafRef.current = null;
      }
      return;
    }

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const next = tRef.current + (dt * 1000 * speed) / durationMs;
      if (next >= 1) {
        if (loop) {
          updateT(0);
          playRafRef.current = requestAnimationFrame(tick);
        } else {
          updateT(1);
          playRafRef.current = null;
          setPlaying(false);
        }
        return;
      }
      updateT(next);
      playRafRef.current = requestAnimationFrame(tick);
    };
    playRafRef.current = requestAnimationFrame(tick);

    return () => {
      if (playRafRef.current !== null) {
        cancelAnimationFrame(playRafRef.current);
        playRafRef.current = null;
      }
    };
  }, [playing, speed, durationMs, loop]);

  // Cleanup morph RAF on unmount
  useEffect(() => {
    return () => {
      morphGenRef.current += 1;
      if (morphRafRef.current !== null) {
        cancelAnimationFrame(morphRafRef.current);
        morphRafRef.current = null;
      }
      if (playRafRef.current !== null) {
        cancelAnimationFrame(playRafRef.current);
        playRafRef.current = null;
      }
    };
  }, []);

  const animateMorphTo = (targetState: InteractiveShiftState) => {
    const start = morphSnapRef.current;
    const target = buildShiftSnapshot(targetState, spec.players);

    const gen = ++morphGenRef.current;
    const targetPlayId = playId;
    if (morphRafRef.current !== null) {
      cancelAnimationFrame(morphRafRef.current);
      morphRafRef.current = null;
    }
    const t0 = performance.now();
    const morphMs = 520;

    const step = (now: number) => {
      if (morphGenRef.current !== gen || activePlayIdRef.current !== targetPlayId) {
        return;
      }
      const u = easeInOutCubic(clamp01((now - t0) / morphMs));

      const nextPlayers: Record<string, [number, number]> = {};
      for (const p of spec.players) {
        const sp = start.players[p.id] ?? [p.x, p.y];
        const tp = target.players[p.id] ?? [p.x, p.y];
        nextPlayers[p.id] = [
          sp[0] + (tp[0] - sp[0]) * u,
          sp[1] + (tp[1] - sp[1]) * u,
        ];
      }

      const nextDefs: Record<string, { x: number; y: number; facing: number }> = {};
      for (const d of targetState.defenders) {
        const sd = start.defenders[d.id] ?? { x: d.x, y: d.y, facing: d.facing };
        const td = target.defenders[d.id];
        let dAng = td.facing - sd.facing;
        while (dAng > 180) dAng -= 360;
        while (dAng < -180) dAng += 360;
        nextDefs[d.id] = {
          x: sd.x + (td.x - sd.x) * u,
          y: sd.y + (td.y - sd.y) * u,
          facing: sd.facing + dAng * u,
        };
      }

      const discDist = Math.hypot(
        target.disc[0] - start.disc[0],
        target.disc[1] - start.disc[1],
      );
      const arcHeight = discDist > 25 ? Math.min(34, discDist * 0.18) : 0;
      const nextDisc: [number, number] = [
        start.disc[0] + (target.disc[0] - start.disc[0]) * u,
        start.disc[1] + (target.disc[1] - start.disc[1]) * u - Math.sin(u * Math.PI) * arcHeight,
      ];

      const snap: MorphSnapshot = {
        disc: nextDisc,
        players: nextPlayers,
        defenders: nextDefs,
      };
      morphSnapRef.current = snap;
      setMorphSnap(snap);

      if (u < 1) {
        morphRafRef.current = requestAnimationFrame(step);
      } else {
        morphRafRef.current = null;
      }
    };

    morphRafRef.current = requestAnimationFrame(step);
  };

  const snapToShift = (nextIdx: number) => {
    const targetShift = shifts[nextIdx];
    if (!targetShift) return;
    morphGenRef.current += 1;
    if (morphRafRef.current !== null) {
      cancelAnimationFrame(morphRafRef.current);
      morphRafRef.current = null;
    }
    const snap = buildShiftSnapshot(targetShift, spec.players);
    morphSnapRef.current = snap;
    setMorphSnap(snap);
    setCounterIdx(null);
    setShiftIdx(nextIdx);
  };

  const transitionToShift = (nextIdx: number) => {
    if (nextIdx === shiftIdx && counterIdx === null) return;
    const targetShift = shifts[nextIdx];
    if (!targetShift) return;

    if (nextIdx !== 0 && !showDefense) {
      setShowDefense(true);
    }
    setPlaying(false);
    updateT(0);
    setCounterIdx(null);
    setShiftIdx(nextIdx);
    animateMorphTo(targetShift);
  };

  const transitionToCounter = (nextCounterIdx: number | null) => {
    if (nextCounterIdx === counterIdx && shiftIdx === 0) return;
    if (nextCounterIdx !== null && !counters[nextCounterIdx]) return;

    setPlaying(false);
    updateT(0);
    setShiftIdx(0);
    setCounterIdx(nextCounterIdx);

    const targetState =
      nextCounterIdx !== null
        ? mergeCounterWithShift(primaryShift, counters[nextCounterIdx])
        : primaryShift;
    animateMorphTo(targetState);
  };

  const handleTogglePlay = () => {
    dismissFieldHint();
    if (!shiftIsPlayable) {
      snapToShift(0);
      updateT(0);
      setPlaying(true);
      return;
    }
    if (tRef.current >= 0.99) updateT(0);
    setPlaying((p) => !p);
  };
  handleTogglePlayRef.current = handleTogglePlay;

  useEffect(() => {
    if (!hasRoutes) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code !== 'Space' && e.key !== ' ') || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      if (
        e.target instanceof Element &&
        e.target.closest(
          'input, textarea, select, button, a, [role="button"], [role="tab"], [contenteditable="true"]',
        )
      ) {
        return;
      }
      e.preventDefault();
      dismissFieldHint();
      handleTogglePlayRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasRoutes]);

  const handleSeek = (nextT: number) => {
    dismissFieldHint();
    if (!shiftIsPlayable) {
      snapToShift(0);
    }
    setPlaying(false);
    updateT(clamp01(nextT));
  };

  const handleRewind = () => {
    setPlaying(false);
    updateT(0);
  };

  const handleReset = () => {
    setPlaying(false);
    updateT(0);
    setSpotlight(null);
    if (counterIdx !== null || shiftIdx !== 0) {
      transitionToCounter(null);
    } else {
      snapToShift(0);
    }
  };

  const toggleSpotlight = (kind: 'offense' | 'defense', id: string) => {
    dismissFieldHint();
    setSpotlight((prev) =>
      prev && prev.kind === kind && prev.id === id ? null : { kind, id },
    );
  };

  // Compute live positions for players at current timeline t (or morph snapshot when in swing shift)
  const renderedPlayers = useMemo(() => {
    return spec.players.map((p) => {
      const ov = effectiveShift.playerOverrides?.[p.id];
      const basePos = morphSnap.players[p.id] ?? [ov ? ov.x : p.x, ov ? ov.y : p.y];
      let cx = basePos[0];
      let cy = basePos[1];
      const activeRoute = effectiveShift.routeOverrides
        ? effectiveShift.routeOverrides[p.id] ?? undefined
        : p.route;
      if (shiftIsPlayable && activeRoute && t > 0) {
        const span = Math.max(0.01, activeRoute.endAt - activeRoute.startAt);
        const u = easeInOutCubic(clamp01((t - activeRoute.startAt) / span));
        const [rx, ry] = evalCurve(activeRoute.curve, activeRoute.points, u);
        cx = rx;
        cy = ry;
      }
      const baseLabel = ov?.label ?? p.label;
      const altMirrorLabel = ov?.mirrorLabel ?? p.mirrorLabel;
      const baseRole = ov?.role ?? p.role;
      const altMirrorRole = ov?.mirrorRole ?? p.mirrorRole;
      return {
        player: p,
        x: mirrorX(cx, mirrored),
        y: cy,
        displayLabel: mirrored && altMirrorLabel ? altMirrorLabel : baseLabel,
        displayRole: mirrored && altMirrorRole ? altMirrorRole : baseRole,
      };
    });
  }, [spec.players, effectiveShift.playerOverrides, effectiveShift.routeOverrides, morphSnap.players, shiftIsPlayable, t, mirrored]);

  // Compute live positions & angles for defenders
  const renderedDefenders = useMemo(() => {
    return effectiveShift.defenders.map((d) => {
      const morphed = morphSnap.defenders[d.id] ?? { x: d.x, y: d.y, facing: d.facing };
      let cx = morphed.x;
      let cy = morphed.y;
      let facing = morphed.facing;
      if (shiftIsPlayable && d.track && t > 0) {
        const span = Math.max(0.01, d.track.endAt - d.track.startAt);
        const u = easeInOutCubic(clamp01((t - d.track.startAt) / span));
        const [tx, ty] = evalCurve(d.track.curve, d.track.points, u);
        cx = tx;
        cy = ty;
        if (d.track.endFacing !== undefined) {
          let dAng = d.track.endFacing - d.facing;
          while (dAng > 180) dAng -= 360;
          while (dAng < -180) dAng += 360;
          facing = d.facing + dAng * u;
        }
      }
      return {
        defender: d,
        x: mirrorX(cx, mirrored),
        y: cy,
        facing: mirrorFacing(facing, mirrored),
        length: d.length ?? 36,
        displayLabel: mirrored && d.mirrorLabel ? d.mirrorLabel : d.label,
        displayRole: mirrored && d.mirrorRole ? d.mirrorRole : d.role,
      };
    });
  }, [effectiveShift.defenders, morphSnap.defenders, shiftIsPlayable, t, mirrored]);

  // Memoize static cut routes for current shift/mirroring so 60fps playback doesn't rebuild path strings
  const staticRoutes = useMemo(() => {
    return spec.players
      .map((player) => {
        const route = effectiveShift.routeOverrides
          ? effectiveShift.routeOverrides[player.id] ?? undefined
          : player.route;
        if (!route) return null;
        return {
          playerId: player.id,
          route,
          dPath: buildRoutePath(route, mirrored),
          colorHex: ARROW_HEX[route.color] ?? ARROW_HEX.cyan,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [spec.players, effectiveShift.routeOverrides, mirrored]);

  // Compute glowing gold Frisbee position
  const activeThrow =
    effectiveShift.discThrow !== undefined
      ? effectiveShift.discThrow
      : isBaseShift
        ? spec.discThrow
        : null;

  const throwPreviewPath = useMemo(() => {
    if (!activeThrow) return null;
    const fx = mirrorX(activeThrow.from[0], mirrored);
    const fy = activeThrow.from[1];
    const tx = mirrorX(activeThrow.to[0], mirrored);
    const ty = activeThrow.to[1];
    const arc = activeThrow.arc ?? 14;
    const cx = (fx + tx) / 2;
    const cy = (fy + ty) / 2 - 2 * arc;
    return `M ${fx.toFixed(1)} ${fy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
  }, [activeThrow, mirrored]);

  const discXY = useMemo<[number, number]>(() => {
    let dx = morphSnap.disc[0];
    let dy = morphSnap.disc[1];
    if (shiftIsPlayable && activeThrow && t >= activeThrow.startAt) {
      const span = Math.max(0.01, activeThrow.endAt - activeThrow.startAt);
      const u = easeInOutCubic(clamp01((t - activeThrow.startAt) / span));
      const arc = activeThrow.arc ?? 14;
      dx = activeThrow.from[0] + (activeThrow.to[0] - activeThrow.from[0]) * u;
      dy =
        activeThrow.from[1] +
        (activeThrow.to[1] - activeThrow.from[1]) * u -
        Math.sin(u * Math.PI) * arc;
    }
    return [mirrorX(dx, mirrored), dy];
  }, [morphSnap.disc, shiftIsPlayable, activeThrow, t, mirrored]);

  // Active beat note
  const activeBeat = useMemo(() => {
    if (!activeBeatsList || activeBeatsList.length === 0) return null;
    let current = activeBeatsList[0];
    for (const b of activeBeatsList) {
      if (t >= b.t - 0.04) current = b;
    }
    return current;
  }, [activeBeatsList, t]);

  // Active spotlight details
  const spotlightInfo = useMemo(() => {
    if (!spotlight) return null;
    if (spotlight.kind === 'offense') {
      const found = renderedPlayers.find((r) => r.player.id === spotlight.id);
      if (!found) return null;
      return {
        kind: 'offense' as const,
        badge: `Offense · ${found.displayLabel}`,
        text: found.displayRole,
      };
    }
    const foundDef = renderedDefenders.find((r) => r.defender.id === spotlight.id);
    if (!foundDef) return null;
    return {
      kind: 'defense' as const,
      badge: `Defense Spotlight · ${foundDef.displayLabel}`,
      text: foundDef.displayRole,
    };
  }, [spotlight, renderedPlayers, renderedDefenders]);

  const forceBanner = mirrored
    ? (spec.mirrorForceLabel ?? 'Force Flipped (Mirrored)')
    : (spec.baseForceLabel ?? 'Base Force');

  const activeShiftNote =
    mirrored && effectiveShift.mirrorNote ? effectiveShift.mirrorNote : effectiveShift.note;

  const renderZone = (zone: InteractiveZone, idx: number) => {
    const stroke = ZONE_HEX[zone.color] ?? '#34d399';
    const dash = zone.dashed ? '9 7' : undefined;
    if (zone.shape === 'rect' && zone.bounds) {
      const [x0, y0, x1, y1] = zone.bounds;
      const mx0 = Math.min(mirrorX(x0, mirrored), mirrorX(x1, mirrored));
      const mx1 = Math.max(mirrorX(x0, mirrored), mirrorX(x1, mirrored));
      return (
        <rect
          key={idx}
          x={mx0}
          y={y0}
          width={mx1 - mx0}
          height={y1 - y0}
          rx={10}
          fill={stroke}
          fillOpacity={0.07}
          stroke={stroke}
          strokeWidth={2.5}
          strokeDasharray={dash}
        />
      );
    }
    if (zone.shape === 'ellipse' && zone.bounds) {
      const [x0, y0, x1, y1] = zone.bounds;
      const cx = mirrorX((x0 + x1) / 2, mirrored);
      const cy = (y0 + y1) / 2;
      const rx = Math.abs(x1 - x0) / 2;
      const ry = Math.abs(y1 - y0) / 2;
      return (
        <ellipse
          key={idx}
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill={stroke}
          fillOpacity={0.07}
          stroke={stroke}
          strokeWidth={2.5}
          strokeDasharray={dash}
        />
      );
    }
    if (zone.shape === 'triangle' && zone.points && zone.points.length >= 3) {
      const ptsStr = zone.points
        .map(([px, py]) => `${mirrorX(px, mirrored).toFixed(1)},${py.toFixed(1)}`)
        .join(' ');
      return (
        <polygon
          key={idx}
          points={ptsStr}
          fill={stroke}
          fillOpacity={0.08}
          stroke={stroke}
          strokeWidth={2.5}
          strokeDasharray={dash}
          strokeLinejoin="round"
        />
      );
    }
    return null;
  };

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shadow-sm text-slate-100">
      {/* Top Force / Flip / Defense Bar */}
      <div className="px-2.5 py-2 bg-slate-950/95 border-b border-slate-800 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="text-[11px] font-extrabold tracking-tight text-white truncate">
            {forceBanner}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {spec.mode === 'offense' && (
            <button
              type="button"
              onClick={() => {
                setShowDefense((prev) => {
                  const next = !prev;
                  if (!next && spotlight?.kind === 'defense') setSpotlight(null);
                  return next;
                });
              }}
              aria-pressed={showDefense}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                showDefense
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50'
                  : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
              }`}
            >
              <Shield className="w-3 h-3" />
              Def {showDefense ? 'On' : 'Off'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMirrored((m) => !m)}
            aria-pressed={mirrored}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mirrored
                ? 'bg-[var(--accent)] text-white border border-orange-400/60 shadow-xs'
                : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            <FlipHorizontal2 className="w-3 h-3" />
            Flip Force
          </button>
        </div>
      </div>

      {/* Play Animations & Counters Strip (eye-level above chalkboard) */}
      {counters.length > 0 && (
        <div className="px-2.5 py-2 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center gap-1.5">
          <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-teal-300 mr-0.5">
            Counters:
          </span>
          <button
            type="button"
            onClick={() => transitionToCounter(null)}
            className={`shrink-0 px-2.5 py-1.5 min-h-[34px] rounded-lg text-[11px] font-bold leading-tight transition-colors cursor-pointer ${
              counterIdx === null && shiftIdx === 0
                ? 'bg-teal-600 text-white border border-teal-400/70 shadow-xs'
                : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            Base Play
          </button>
          {counters.map((c, idx) => {
            const selected = counterIdx === idx;
            const lbl = mirrored && c.mirrorLabel ? c.mirrorLabel : c.label;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => transitionToCounter(idx)}
                className={`shrink-0 px-2.5 py-1.5 min-h-[34px] rounded-lg text-[11px] font-bold leading-tight transition-colors cursor-pointer ${
                  selected
                    ? 'bg-teal-600 text-white border border-teal-400/70 shadow-xs'
                    : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700'
                }`}
              >
                {lbl}
              </button>
            );
          })}
        </div>
      )}

      {/* Nano Banana Dusty Chalkboard + Animated SVG Layer */}
      <div className="relative bg-[#0f172a] py-1.5 px-2">
        <div
          className="relative mx-auto w-full max-w-[288px] sm:max-w-[332px] aspect-[428/760] rounded-lg overflow-hidden shadow-inner border border-slate-800/80 select-none"
          style={{
            backgroundColor: '#131c2e',
            backgroundImage: `url('${FIELD_BG_URL}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Subtle top/bottom vignette for legibility */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(11,17,30,0.35) 0%, rgba(11,17,30,0.06) 18%, rgba(11,17,30,0.06) 84%, rgba(11,17,30,0.42) 100%)',
            }}
          />

          {/* Compact floating overlay badge */}
          <div className="absolute top-2.5 inset-x-2.5 z-10 flex items-center justify-between pointer-events-none text-[10px] font-bold uppercase tracking-wider">
            <span className="px-2 py-0.5 rounded-md bg-slate-950/75 border border-slate-700/70 text-slate-200">
              {mirrored && effectiveShift.mirrorLabel ? effectiveShift.mirrorLabel : effectiveShift.label}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-950/75 border border-slate-700/70 text-teal-300">
              Attacking ↑
            </span>
          </div>

          <svg
            viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
            role="img"
            aria-label={`Interactive chalkboard diagram for ${playName}`}
            className={`relative z-10 w-full h-full block touch-manipulation ${
              hasRoutes || spotlight ? 'cursor-pointer' : ''
            }`}
            onClick={() => {
              if (spotlight) {
                setSpotlight(null);
                return;
              }
              if (hasRoutes) {
                dismissFieldHint();
                handleTogglePlay();
              }
            }}
          >
            <defs>
              <filter
                id={`chalk-${uid}`}
                filterUnits="userSpaceOnUse"
                x="-16"
                y="-16"
                width={CANVAS_W + 32}
                height={CANVAS_H + 32}
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.9"
                  numOctaves="2"
                  seed="7"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="1.35"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              <filter id={`disc-glow-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {(Object.keys(ARROW_HEX) as ChalkArrowColor[]).map((c) => (
                <marker
                  key={c}
                  id={`arr-${c}-${uid}`}
                  viewBox="0 0 12 12"
                  refX="8.5"
                  refY="6"
                  markerWidth="6.2"
                  markerHeight="6.2"
                  orient="auto"
                >
                  <path
                    d="M 1.5 1.5 L 10 6 L 1.5 10.5"
                    fill="none"
                    stroke={ARROW_HEX[c]}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </marker>
              ))}
            </defs>

            {/* Static Chalk Layer: zone overlays + cut routes share one filter pass */}
            <g filter={`url(#chalk-${uid})`} className="pointer-events-none">
              {effectiveShowDefense &&
                effectiveShift.zones &&
                effectiveShift.zones.map((z, i) => renderZone(z, i))}

              {staticRoutes.map(({ playerId, route, dPath, colorHex }) => {
                const isSelected =
                  spotlight?.kind === 'offense' && spotlight.id === playerId;
                const dimForShift = !shiftIsPlayable;
                const dimForSpotlight =
                  Boolean(spotlight) && !isSelected;

                const opacity = dimForShift
                  ? 0.22
                  : isSelected
                    ? 1
                    : dimForSpotlight
                      ? 0.26
                      : 0.92;

                return (
                  <g
                    key={`route-${effectiveShift.id}-${playerId}`}
                    style={{ transition: 'opacity 180ms ease' }}
                    opacity={opacity}
                  >
                    <path
                      d={dPath}
                      fill="none"
                      stroke={colorHex}
                      strokeWidth={isSelected ? 7.2 : 5.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={route.dashed || dimForShift ? '10 8' : undefined}
                      markerEnd={`url(#arr-${route.color}-${uid})`}
                    />
                  </g>
                );
              })}
            </g>

            {/* Paused gold throw-arc preview */}
            {shiftIsPlayable && !playing && throwPreviewPath && (
              <path
                d={throwPreviewPath}
                fill="none"
                stroke="#facc15"
                strokeWidth={2.4}
                strokeDasharray="6 6"
                strokeLinecap="round"
                opacity={0.45}
                className="pointer-events-none"
              />
            )}

            {/* Dynamic Chalk Layer: coral defender bars + teal O rings share one filter pass */}
            <g filter={`url(#chalk-${uid})`} className="pointer-events-none">
              {effectiveShowDefense &&
                renderedDefenders.map(({ defender, x, y, facing, length }) => {
                  const rad = (facing * Math.PI) / 180 + Math.PI / 2;
                  const half = length / 2;
                  const x1 = x - Math.cos(rad) * half;
                  const y1 = y - Math.sin(rad) * half;
                  const x2 = x + Math.cos(rad) * half;
                  const y2 = y + Math.sin(rad) * half;
                  const isSelected =
                    spotlight?.kind === 'defense' && spotlight.id === defender.id;
                  const dimmed = Boolean(spotlight) && !isSelected;
                  return (
                    <line
                      key={`chalk-def-${defender.id}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isSelected ? '#ff8573' : '#f46a55'}
                      strokeWidth={isSelected ? 7.4 : 6.2}
                      strokeLinecap="round"
                      opacity={dimmed ? 0.35 : 1}
                      style={{ transition: 'opacity 180ms ease' }}
                    />
                  );
                })}

              {renderedPlayers.map(({ player, x, y }) => {
                const isSelected =
                  spotlight?.kind === 'offense' && spotlight.id === player.id;
                const dimmed = Boolean(spotlight) && !isSelected;
                return (
                  <circle
                    key={`chalk-off-${player.id}`}
                    cx={x}
                    cy={y}
                    r={isSelected ? 19 : 17.5}
                    fill="rgba(20, 31, 48, 0.94)"
                    stroke={isSelected ? '#5eead4' : '#2aedc1'}
                    strokeWidth={isSelected ? 3.8 : 3.2}
                    opacity={dimmed ? 0.42 : 1}
                    style={{ transition: 'opacity 180ms ease' }}
                  />
                );
              })}
            </g>

            {/* Interactive Defenders (hit area, highlight, spotlight halo, focus ring, clamped badge) */}
            {effectiveShowDefense && (
              <g>
                {renderedDefenders.map(({ defender, x, y, facing, length, displayLabel }) => {
                  const rad = (facing * Math.PI) / 180 + Math.PI / 2;
                  const half = length / 2;
                  const x1 = x - Math.cos(rad) * half;
                  const y1 = y - Math.sin(rad) * half;
                  const x2 = x + Math.cos(rad) * half;
                  const y2 = y + Math.sin(rad) * half;

                  const isSelected =
                    spotlight?.kind === 'defense' && spotlight.id === defender.id;
                  const dimmed = Boolean(spotlight) && !isSelected;

                  const offsetX = defender.fieldLabelOffset
                    ? mirrored
                      ? -defender.fieldLabelOffset[0]
                      : defender.fieldLabelOffset[0]
                    : 0;
                  const offsetY = defender.fieldLabelOffset ? defender.fieldLabelOffset[1] : -18;
                  const badgeHalfW = Math.max(18, displayLabel.length * 4.4 + 8);
                  const badgeWidth = badgeHalfW * 2;
                  const badgeX = Math.max(
                    badgeHalfW + 6,
                    Math.min(CANVAS_W - badgeHalfW - 6, x + offsetX),
                  );
                  const badgeY = Math.max(16, Math.min(CANVAS_H - 14, y + offsetY));

                  return (
                    <g
                      key={defender.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Spotlight defender ${displayLabel}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSpotlight('defense', defender.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleSpotlight('defense', defender.id);
                        }
                      }}
                      className="group cursor-pointer focus:outline-none"
                      opacity={dimmed ? 0.35 : 1}
                      style={{ transition: 'opacity 180ms ease' }}
                    >
                      {/* Keyboard focus-visible indicator */}
                      <circle
                        cx={x}
                        cy={y}
                        r={24}
                        fill="none"
                        stroke="#fef08a"
                        strokeWidth={2.5}
                        strokeDasharray="4 3"
                        className="pointer-events-none opacity-0 group-focus-visible:opacity-100"
                      />

                      {/* Spotlight halo */}
                      {isSelected && (
                        <>
                          <circle
                            cx={x}
                            cy={y}
                            r={26}
                            fill="rgba(244, 106, 85, 0.18)"
                            stroke="#fb7185"
                            strokeWidth={2}
                            strokeDasharray="5 4"
                          />
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="#fda4af"
                            strokeWidth={13}
                            strokeLinecap="round"
                            opacity={0.35}
                          />
                        </>
                      )}

                      {/* Generous invisible hit area for mobile thumbs */}
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="transparent"
                        strokeWidth={30}
                        strokeLinecap="round"
                      />

                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#ffd0c7"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        opacity={0.5}
                        className="pointer-events-none"
                      />

                      {/* Subtle field tag (always on for showFieldLabel or when spotlighted) */}
                      {(defender.showFieldLabel || isSelected) && (
                        <g transform={`translate(${badgeX}, ${badgeY})`}>
                          <rect
                            x={-badgeHalfW}
                            y={-10}
                            width={badgeWidth}
                            height={18}
                            rx={6}
                            fill={isSelected ? '#9f1239' : 'rgba(15, 23, 42, 0.82)'}
                            stroke={isSelected ? '#fda4af' : 'rgba(244, 106, 85, 0.55)'}
                            strokeWidth={1.2}
                          />
                          <text
                            x={0}
                            y={-1}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={isSelected ? '#fff1f2' : '#fecdd3'}
                            fontSize="10.5"
                            fontWeight="800"
                            fontFamily="system-ui, -apple-system, sans-serif"
                          >
                            {displayLabel}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Interactive Offensive Players (compact hit target, focus ring, crisp label) */}
            <g>
              {renderedPlayers.map(({ player, x, y, displayLabel }) => {
                const isSelected =
                  spotlight?.kind === 'offense' && spotlight.id === player.id;
                const dimmed = Boolean(spotlight) && !isSelected;

                return (
                  <g
                    key={player.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Spotlight player ${displayLabel}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSpotlight('offense', player.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleSpotlight('offense', player.id);
                      }
                    }}
                    className="group cursor-pointer focus:outline-none"
                    opacity={dimmed ? 0.42 : 1}
                    style={{ transition: 'opacity 180ms ease' }}
                  >
                    {/* Compact mobile touch hit area so tight defenders stay tappable */}
                    <circle cx={x} cy={y} r={20} fill="transparent" />

                    {/* Keyboard focus-visible indicator */}
                    <circle
                      cx={x}
                      cy={y}
                      r={23}
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth={2.5}
                      strokeDasharray="4 3"
                      className="pointer-events-none opacity-0 group-focus-visible:opacity-100"
                    />

                    {/* Spotlight halo */}
                    {isSelected && (
                      <circle
                        cx={x}
                        cy={y}
                        r={24}
                        fill="rgba(42, 237, 193, 0.18)"
                        stroke="#5eead4"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                      />
                    )}

                    {/* Crisp centered white label */}
                    <text
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#f8fafc"
                      fontSize="16"
                      fontWeight="800"
                      fontFamily="system-ui, -apple-system, sans-serif"
                      className="pointer-events-none"
                    >
                      {displayLabel}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Prominent Glowing Gold Chalk Frisbee */}
            <g className="pointer-events-none" filter={`url(#disc-glow-${uid})`}>
              <circle cx={discXY[0]} cy={discXY[1]} r={13} fill="rgba(250, 204, 21, 0.25)" />
              <circle
                cx={discXY[0]}
                cy={discXY[1]}
                r={7.5}
                fill="#facc15"
                stroke="#fef9c3"
                strokeWidth={2}
              />
              <circle
                cx={discXY[0]}
                cy={discXY[1]}
                r={3.5}
                fill="none"
                stroke="#ca8a04"
                strokeWidth={1.1}
                opacity={0.75}
              />
            </g>
          </svg>

          {!hintDismissed && !playing && t === 0 && !spotlight && (
            <div className="absolute bottom-2.5 inset-x-2.5 z-10 flex justify-center pointer-events-none">
              <span className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-700/80 text-[10px] font-semibold text-slate-200 shadow-xs text-center">
                {hasRoutes
                  ? 'Tap field to play · Tap any player for their read'
                  : 'Tap any player or defender for their read'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Controls Deck */}
      <div className="p-3 bg-slate-900/95 border-t border-slate-800 space-y-2.5">
        {/* 1. Playback Scrubber & Beats (2 clean rows on mobile for full-width scrubber) */}
        {hasRoutes && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                title={!shiftIsPlayable ? 'Return to Base Play and play animation' : undefined}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>
                  {playing
                    ? 'Pause'
                    : !shiftIsPlayable
                      ? 'Play Base'
                      : t >= 0.99
                        ? 'Replay'
                        : 'Play'}
                </span>
              </button>

              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(t * 100)}
                aria-label="Play timeline scrubber"
                onChange={(e) => handleSeek(Number(e.target.value) / 100)}
                className="flex-1 min-w-0 accent-orange-500 cursor-pointer h-3"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLoop((l) => !l)}
                aria-pressed={loop}
                title={loop ? 'Looping on' : 'Loop playback'}
                aria-label={loop ? 'Turn off loop playback' : 'Loop playback'}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                  loop
                    ? 'bg-teal-500/20 text-teal-300 border-teal-500/50'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Loop</span>
              </button>

              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
                title="Toggle playback speed"
                aria-label={`Playback speed ${speed}x, toggle speed`}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                {speed}×
              </button>

              <button
                type="button"
                onClick={handleRewind}
                title="Rewind current view to start"
                aria-label="Rewind to start"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
                <span>Rewind</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                title="Reset to Base Play"
                aria-label="Reset to Base Play"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {activeBeatsList && activeBeatsList.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeBeatsList.map((b) => {
                  const active = shiftIsPlayable && activeBeat?.id === b.id;
                  const lbl = mirrored && b.mirrorLabel ? b.mirrorLabel : b.label;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSeek(b.t)}
                      className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-teal-500/20 text-teal-300 border border-teal-500/50'
                          : 'bg-slate-800/90 text-slate-300 border border-slate-700/80 hover:bg-slate-700'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 2. Defensive Swing Shifts / Wrinkles */}
        {shifts.length > 1 && (
          <div className={`space-y-1.5 ${hasRoutes ? 'pt-2 border-t border-slate-800/90' : ''}`}>
            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              <span>
                {spec.shiftsTitle ??
                  (spec.mode === 'defense' ? 'Defensive Shifts & Looks' : 'Defensive Swing Shifts')}
              </span>
              <span className="text-rose-300/90">
                {spec.shiftsHint ?? (spec.mode === 'defense' ? 'Tap to Shift' : 'Tap to Swing Disc')}
              </span>
            </div>
            <div
              className={`grid gap-1.5 ${
                shifts.length === 2 || shifts.length === 4 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {shifts.map((sh, idx) => {
                const selected = counterIdx === null && idx === shiftIdx;
                const lbl = mirrored && sh.mirrorLabel ? sh.mirrorLabel : sh.label;
                return (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => transitionToShift(idx)}
                    className={`px-2.5 py-1.5 min-h-[38px] rounded-lg text-[11px] font-bold text-center leading-tight transition-colors cursor-pointer ${
                      selected
                        ? 'bg-rose-600 text-white border border-rose-400/70 shadow-xs'
                        : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Active Spotlight / Beat Coaching Cue */}
        <div
          className={`rounded-xl border p-2.5 text-xs leading-relaxed transition-colors ${
            spotlightInfo?.kind === 'defense'
              ? 'bg-rose-950/40 border-rose-500/40 text-rose-100'
              : spotlightInfo?.kind === 'offense'
                ? 'bg-teal-950/40 border-teal-500/40 text-teal-100'
                : 'bg-slate-950/70 border-slate-800 text-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span
              className={`text-[10px] font-extrabold uppercase tracking-wider ${
                spotlightInfo?.kind === 'defense'
                  ? 'text-rose-300'
                  : spotlightInfo?.kind === 'offense'
                    ? 'text-teal-300'
                    : 'text-amber-300'
              }`}
            >
              {spotlightInfo
                ? spotlightInfo.badge
                : activeCounter && t === 0
                  ? `Counter · ${mirrored && activeCounter.mirrorLabel ? activeCounter.mirrorLabel : activeCounter.label}`
                  : !shiftIsPlayable || (!isBaseShift && t === 0)
                    ? `Shift Read · ${mirrored && effectiveShift.mirrorLabel ? effectiveShift.mirrorLabel : effectiveShift.label}`
                    : activeBeat
                      ? `${mirrored && activeBeat.mirrorLabel ? activeBeat.mirrorLabel : activeBeat.label}`
                      : 'Coaching Read'}
            </span>
            {spotlightInfo && (
              <button
                type="button"
                onClick={() => setSpotlight(null)}
                className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
          <p className="text-[12px] leading-snug">
            {spotlightInfo
              ? spotlightInfo.text
              : (activeCounter && t === 0) || !shiftIsPlayable || (!isBaseShift && t === 0)
                ? activeShiftNote
                : activeBeat
                  ? mirrored && activeBeat.mirrorNote
                    ? activeBeat.mirrorNote
                    : activeBeat.note
                  : activeShiftNote}
          </p>
        </div>

        {/* 4. Collapsible Quick Tap-to-Spotlight Chips (Defense & Offense) */}
        <div className="pt-0.5">
          <button
            type="button"
            onClick={() => setShowSpotlightChips((v) => !v)}
            aria-expanded={showSpotlightChips}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 text-[11px] font-bold text-slate-300 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-teal-400" />
              <span>Player Roles &amp; Spotlight</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
              {!showSpotlightChips && <span className="hidden sm:inline">Tap field or open</span>}
              {showSpotlightChips ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {showSpotlightChips && (
            <div className="space-y-1.5 pt-2">
              {effectiveShowDefense && renderedDefenders.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300 mr-1">
                    Defense:
                  </span>
                  {renderedDefenders.map(({ defender, displayLabel }) => {
                    const selected =
                      spotlight?.kind === 'defense' && spotlight.id === defender.id;
                    return (
                      <button
                        key={defender.id}
                        type="button"
                        onClick={() => toggleSpotlight('defense', defender.id)}
                        className={`px-2.5 py-1 min-h-[32px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-rose-500 text-white border border-rose-300'
                            : 'bg-slate-800/90 text-rose-200 border border-rose-500/30 hover:border-rose-400'
                        }`}
                      >
                        {displayLabel}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-300 mr-1">
                  Offense:
                </span>
                {renderedPlayers.map(({ player, displayLabel }) => {
                  const selected =
                    spotlight?.kind === 'offense' && spotlight.id === player.id;
                  return (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => toggleSpotlight('offense', player.id)}
                      className={`px-2.5 py-1 min-h-[32px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-teal-500 text-slate-950 border border-teal-200'
                          : 'bg-slate-800/90 text-teal-200 border border-teal-500/30 hover:border-teal-400'
                      }`}
                    >
                      {displayLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
