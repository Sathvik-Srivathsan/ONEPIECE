import type {
  ArchiveModel,
  DistributionBin,
  EpisodeRecord,
  Insight,
  Statistics,
} from '../types/episode';
import { formatEquivalent, formatInt, formatPercent } from './format';

export function computeStatistics(records: EpisodeRecord[]): Statistics {
  if (records.length === 0) {
    return {
      episodeCount: 0,
      distinctChapters: 0,
      totalEquivalents: 0,
      mean: 0,
      median: 0,
      min: 0,
      max: 0,
      maxEpisode: 0,
      zeroChapterCount: 0,
      denominator: 0,
    };
  }

  const values = records.map((record) => record.equivalents);
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  const totalEquivalents = values.reduce((total, value) => total + value, 0);

  const chapters = new Set<number>();
  for (const record of records) {
    for (const chapter of record.chapters) chapters.add(chapter);
  }

  let maxRecord = records[0];
  for (const record of records) {
    if (record.equivalents > maxRecord.equivalents) {
      maxRecord = record;
    }
  }

  return {
    episodeCount: records.length,
    distinctChapters: chapters.size,
    totalEquivalents,
    mean: totalEquivalents / values.length,
    median,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    maxEpisode: maxRecord.episode,
    zeroChapterCount: values.filter((value) => value === 0).length,
    denominator: values.length,
  };
}

/**
 * The scores are fractions (half a chapter, a third of a chapter…), so the bins
 * are half-chapter bands, with an exact zero kept separate from the ≤0.5 band and
 * the last bin left open-ended so no record can fall outside the histogram.
 */
const BIN_DEFINITIONS: Omit<DistributionBin, 'count'>[] = [
  { key: '0', label: '0', min: 0, max: 0 },
  { key: '0-0.5', label: '≤0.5', min: 0, max: 0.5 },
  { key: '0.5-1', label: '0.5–1', min: 0.5, max: 1 },
  { key: '1-1.5', label: '1–1.5', min: 1, max: 1.5 },
  { key: '1.5-2', label: '1.5–2', min: 1.5, max: 2 },
  { key: '2-2.5', label: '2–2.5', min: 2, max: 2.5 },
  { key: '2.5-3', label: '2.5–3', min: 2.5, max: 3 },
  { key: '3-4', label: '3–4', min: 3, max: 4 },
  { key: '4+', label: '4+', min: 4, max: null },
];

function inBin(value: number, bin: Omit<DistributionBin, 'count'>): boolean {
  if (bin.max === null) return value > bin.min;
  if (bin.min === bin.max) return Math.abs(value - bin.min) < 1e-9;
  return value > bin.min && value <= bin.max;
}

/** The validated records inside each bin, aligned with `bins`. */
export function buildBinEpisodes(
  records: EpisodeRecord[],
  bins: DistributionBin[],
): EpisodeRecord[][] {
  return bins.map((bin) => records.filter((record) => inBin(record.equivalents, bin)));
}

export function buildDistribution(records: EpisodeRecord[]): DistributionBin[] {
  return BIN_DEFINITIONS.map((bin) => ({
    ...bin,
    count: records.filter((record) => inBin(record.equivalents, bin)).length,
  }));
}

export function buildInsights(
  records: EpisodeRecord[],
  stats: Statistics,
): Insight[] {
  if (records.length === 0) return [];

  const total = records.length;
  const zero = records.filter((record) => record.chapters.length === 0).length;
  const exactOne = records.filter((record) => Math.abs(record.equivalents - 1) < 1e-9).length;
  const upToOne = records.filter((record) => record.equivalents <= 1 + 1e-9).length;
  const high = records.filter((record) => record.equivalents >= 2).length;

  const insights: Insight[] = [
    {
      value: formatPercent(exactOne / total),
      text: 'of validated episodes land on exactly one chapter-equivalent — a single chapter that no other episode adapts.',
    },
    {
      value: formatPercent(upToOne / total),
      text: 'of episodes sit at or below one chapter-equivalent, which is where almost the whole series lives.',
    },
    {
      value: formatPercent(zero / total),
      text: 'adapt no manga chapters at all (filler and recaps). Zero is recorded in the source, not filled in.',
    },
  ];

  if (high > 0) {
    insights.push({
      value: `${formatInt(high)} ${high === 1 ? 'episode' : 'episodes'}`,
      text: `score two or more chapter-equivalents. The series peak is ${formatEquivalent(
        stats.max,
      )} on episode ${formatInt(stats.maxEpisode)}.`,
    });
  }

  return insights;
}

export function buildArchiveModel(dataset: ArchiveModel['dataset']): ArchiveModel {
  const stats = computeStatistics(dataset.records);
  const bins = buildDistribution(dataset.records);

  return {
    dataset,
    stats,
    bins,
    insights: buildInsights(dataset.records, stats),
  };
}
