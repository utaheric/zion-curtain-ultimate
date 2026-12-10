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

export interface SetPlay {
  id: string;
  name: string;
  situation: PlaySituation;
  formation: string;
  level: SkillLevel;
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
