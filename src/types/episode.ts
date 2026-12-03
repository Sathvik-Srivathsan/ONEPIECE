export interface EpisodeRecord {
  episode: number;
  chapters: number;
  rawEpisode: string;
  rawChapters: string;
  row: number;
  /** The raw episode token used a prefix form such as “n°1019” instead of a bare number. */
  prefixed: boolean;
}

export type RejectReason =
  | 'missing-episode'
  | 'malformed-episode'
  | 'missing-chapters'
  | 'malformed-chapters'
  | 'duplicate-episode';

export interface RejectedRow {
  row: number;
  rawEpisode: string;
  rawChapters: string;
  reason: RejectReason;
  detail: string;
}

export interface DuplicateGroup {
  episode: number;
  rows: number[];
  keptRow: number;
}

export interface Dataset {
  records: EpisodeRecord[];
  rejected: RejectedRow[];
  duplicates: DuplicateGroup[];
  rawRowCount: number;
  columns: string[];
  prefixedEpisodeCount: number;
  episodeMin: number;
  episodeMax: number;
  /** Contiguous episode numbers from episodeMin to episodeMax, including gaps without a record. */
  categories: number[];
  missingEpisodes: number[];
  sourceLabel: string;
}

export interface Statistics {
  episodeCount: number;
  chapterTotal: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  maxEpisode: number;
  zeroChapterCount: number;
  denominator: number;
}

export interface DistributionBin {
  key: string;
  label: string;
  min: number;
  max: number | null;
  count: number;
}

export interface Insight {
  value: string;
  text: string;
}

export interface ArchiveModel {
  dataset: Dataset;
  stats: Statistics;
  bins: DistributionBin[];
  insights: Insight[];
}

export type ChartMode = 'explore' | 'range';
export type YScale = 'zero' | 'fit';

export interface ZoomCommand {
  pct: [number, number];
  signal: number;
}

export interface ChartPoint {
  episode: number;
  chapters: number | null;
}
