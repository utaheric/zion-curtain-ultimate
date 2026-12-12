export type GlossaryCategory =
  | 'Throws'
  | 'Offense & Cuts'
  | 'Defense'
  | 'Rules & Calls'
  | 'Formations & Strategy'
  | 'Spirit & Culture';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type PlaySituation =
  | 'Pull Play'
  | 'Midfield Offense'
  | 'Endzone'
  | 'Zone Offense'
  | 'Defense';

export interface AppConfig {
  title: string;
  shortName: string;
  subtitle: string;
  accentColor: string;
  accentHover: string;
  themeColor: string;
  backgroundColor: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  aliases: string[];
  category: GlossaryCategory;
  level: SkillLevel;
  definition: string;
  onFieldTip: string;
  relatedTerms: string[];
  videoUrl?: string;
}

export interface PlayDiagram {
  label: string;
  url: string;
}

export interface PlayFilmExample {
  label: string;
  url: string;
}

export type ChalkArrowColor = 'cyan' | 'gold' | 'magenta' | 'sky' | 'green';
export type ChalkZoneColor = 'red' | 'green' | 'blue' | 'yellow';

export interface InteractivePlayerRoute {
  color: ChalkArrowColor;
  curve: 'bezier' | 'polyline';
  points: [number, number][];
  startAt: number;
  endAt: number;
  dashed?: boolean;
}

export interface InteractivePlayer {
  id: string;
  label: string;
  mirrorLabel?: string;
  x: number;
  y: number;
  role: string;
  mirrorRole?: string;
  route?: InteractivePlayerRoute;
}

export interface InteractiveDefenderTrack {
  curve: 'bezier' | 'polyline';
  points: [number, number][];
  startAt: number;
  endAt: number;
  endFacing?: number;
}

export interface InteractiveDefender {
  id: string;
  label: string;
  mirrorLabel?: string;
  x: number;
  y: number;
  facing: number;
  length?: number;
  role: string;
  mirrorRole?: string;
  showFieldLabel?: boolean;
  fieldLabelOffset?: [number, number];
  track?: InteractiveDefenderTrack;
}

export interface InteractiveZone {
  shape: 'rect' | 'ellipse' | 'triangle';
  color: ChalkZoneColor;
  dashed?: boolean;
  bounds?: [number, number, number, number];
  points?: [number, number][];
  label?: string;
}

export interface InteractiveBeat {
  id: string;
  label: string;
  mirrorLabel?: string;
  t: number;
  note: string;
  mirrorNote?: string;
}

export interface InteractiveDiscThrow {
  from: [number, number];
  to: [number, number];
  startAt: number;
  endAt: number;
  arc?: number;
}

export interface InteractiveShiftState {
  id: string;
  label: string;
  mirrorLabel?: string;
  note: string;
  mirrorNote?: string;
  discHolderId?: string;
  discSide?: 'left' | 'right' | 'top' | 'bottom';
  discPos?: [number, number];
  playerOverrides?: Record<
    string,
    {
      x: number;
      y: number;
      label?: string;
      mirrorLabel?: string;
      role?: string;
      mirrorRole?: string;
    }
  >;
  defenders: InteractiveDefender[];
  zones?: InteractiveZone[];
  discThrow?: InteractiveDiscThrow | null;
  routeOverrides?: Record<string, InteractivePlayerRoute | null>;
  beats?: InteractiveBeat[];
}

export interface InteractiveCounter {
  id: string;
  label: string;
  mirrorLabel?: string;
  note: string;
  mirrorNote?: string;
  discHolderId?: string;
  discSide?: 'left' | 'right' | 'top' | 'bottom';
  discPos?: [number, number];
  playerOverrides?: Record<
    string,
    {
      x: number;
      y: number;
      label?: string;
      mirrorLabel?: string;
      role?: string;
      mirrorRole?: string;
    }
  >;
  defenders?: InteractiveDefender[];
  routeOverrides: Record<string, InteractivePlayerRoute | null>;
  beats: InteractiveBeat[];
  discThrow?: InteractiveDiscThrow | null;
}

export interface InteractivePlaySpec {
  mode: 'offense' | 'defense';
  baseForceLabel?: string;
  mirrorForceLabel?: string;
  shiftsTitle?: string;
  shiftsHint?: string;
  defaultShowDefense?: boolean;
  durationMs?: number;
  players: InteractivePlayer[];
  beats?: InteractiveBeat[];
  discThrow?: InteractiveDiscThrow;
  shifts: InteractiveShiftState[];
  counters?: InteractiveCounter[];
}

export interface SetPlay {
  id: string;
  name: string;
  situation: PlaySituation;
  formation: string;
  level: SkillLevel;
  focus?: 'deep' | 'under';
  summary: string;
  setupHistory?: string;
  steps: string[];
  whenToUse?: string[];
  variations?: string[];
  coachingKeys: string[];
  relatedTerms: string[];
  diagramUrl?: string;
  diagrams?: PlayDiagram[];
  videoUrl?: string;
  filmExamples?: PlayFilmExample[];
  interactive?: InteractivePlaySpec;
}

export const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  'Throws',
  'Offense & Cuts',
  'Defense',
  'Rules & Calls',
  'Formations & Strategy',
  'Spirit & Culture',
];

export const SKILL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const PLAY_SITUATIONS: PlaySituation[] = [
  'Pull Play',
  'Midfield Offense',
  'Endzone',
  'Zone Offense',
  'Defense',
];
