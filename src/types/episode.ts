export interface EpisodeRecord {
  episode: number;
  /**
   * Weighted chapter-equivalents: each manga chapter contributes 1/|E(c)| to
   * every episode that adapts it, so one chapter is never counted twice.
   */
  equivalents: number;
  /** The actual manga chapters this episode adapts, unique and ascending. */
  chapters: number[];
  /** The episode's full title from the source, or '' when it could not be read. */
  title: string;
  /** First air date as YYYY-MM-DD from the source, or null when unavailable. */
  airDate: string | null;
  rawEpisode: string;
  rawChapter: string;
  row: number;
}

export type RejectReason =
  | 'missing-episode'
  | 'malformed-episode'
  | 'unreadable-chapters'
  | 'duplicate-episode';

export interface RejectedRow {
  row: number;
  rawEpisode: string;
  rawChapter: string;
  reason: RejectReason;
  detail: string;
}

export interface InvalidChapterToken {
  episode: number;
  rawChapter: string;
  token: string;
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
  invalidChapterTokens: InvalidChapterToken[];
  dedupedChapterTokens: number;
  rawRowCount: number;
  sourceLabel: string;
  sourceUrl: string;
  season: string;
  fetchedAt: string | null;
  episodeMin: number;
  episodeMax: number;
  /** Contiguous episode numbers from episodeMin to episodeMax, including gaps. */
  categories: number[];
  missingEpisodes: number[];
  /** Every distinct manga chapter mapped across the validated episodes. */
  distinctChapters: number;
  chapterMin: number;
  chapterMax: number;
}

export interface Statistics {
  episodeCount: number;
  distinctChapters: number;
  totalEquivalents: number;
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
/** How the episode series is drawn: the default bars, or the same values as a line. */
export type ChartType = 'bar' | 'line';

export interface ZoomCommand {
  pct: [number, number];
  signal: number;
}

export interface ChartPoint {
  episode: number;
  equivalents: number | null;
}
