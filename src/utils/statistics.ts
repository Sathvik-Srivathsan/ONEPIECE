import type {
  ArchiveModel,
  DistributionBin,
  EpisodeRecord,
  Insight,
  Statistics,
} from '../types/episode';
import { formatInt, formatPercent } from './format';

export function computeStatistics(records: EpisodeRecord[]): Statistics {
  if (records.length === 0) {
    return {
      episodeCount: 0,
      chapterTotal: 0,
      mean: 0,
      median: 0,
      min: 0,
      max: 0,
      maxEpisode: 0,
      zeroChapterCount: 0,
      denominator: 0,
    };
  }

  const values = records.map((record) => record.chapters);
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  const chapterTotal = values.reduce((total, value) => total + value, 0);

  let maxRecord = records[0];
  for (const record of records) {
    if (record.chapters > maxRecord.chapters) {
      maxRecord = record;
    }
  }

  return {
    episodeCount: records.length,
    chapterTotal,
    mean: chapterTotal / values.length,
    median,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    maxEpisode: maxRecord.episode,
    zeroChapterCount: values.filter((value) => value === 0).length,
    denominator: values.length,
  };
}

/**
 * The chapter counts in this dataset are small, discrete integers, so the bins are
 * exact values first and only grouped where the tail actually needs it. The last bin
 * stays open-ended so no record can ever fall outside the histogram.
 */
const BIN_DEFINITIONS: Omit<DistributionBin, 'count'>[] = [
  { key: '0', label: '0', min: 0, max: 0 },
  { key: '1', label: '1', min: 1, max: 1 },
  { key: '2', label: '2', min: 2, max: 2 },
  { key: '3', label: '3', min: 3, max: 3 },
  { key: '4', label: '4', min: 4, max: 4 },
  { key: '5', label: '5', min: 5, max: 5 },
  { key: '6', label: '6', min: 6, max: 6 },
  { key: '7-8', label: '7–8', min: 7, max: 8 },
  { key: '9-10', label: '9–10', min: 9, max: 10 },
  { key: '11+', label: '11+', min: 11, max: null },
];

export function buildDistribution(records: EpisodeRecord[]): DistributionBin[] {
  const bins = BIN_DEFINITIONS.map((bin) => ({
    ...bin,
    count: records.filter(
      (record) =>
        record.chapters >= bin.min && (bin.max === null || record.chapters <= bin.max),
    ).length,
  }));

  const emptyTailStart = bins.findIndex((bin) => bin.count === 0 && bin.min > 3);

  if (emptyTailStart === -1) {
    return bins;
  }

  // Keep the shape honest but avoid a long row of empty tail bins.
  const tailIsEmpty = bins.slice(emptyTailStart).every((bin) => bin.count === 0);
  return tailIsEmpty ? bins.slice(0, Math.max(emptyTailStart + 1, 6)) : bins;
}

export function buildInsights(
  records: EpisodeRecord[],
  stats: Statistics,
): Insight[] {
  if (records.length === 0) return [];

  const total = records.length;
  const single = records.filter((record) => record.chapters === 1).length;
  const zero = records.filter((record) => record.chapters === 0).length;
  const upToTwo = records.filter((record) => record.chapters <= 2).length;
  const high = records.filter((record) => record.chapters >= 5).length;

  const insights: Insight[] = [
    {
      value: formatPercent(single / total),
      text: 'of validated episodes adapt exactly one manga chapter — the most common outcome in the dataset.',
    },
    {
      value: formatPercent(zero / total),
      text: 'record zero adapted chapters. Zero is a recorded value in the source file, not a missing one.',
    },
    {
      value: formatPercent(upToTwo / total),
      text: 'of episodes adapt two chapters or fewer, which is where almost the whole series sits.',
    },
  ];

  if (high > 0) {
    insights.push({
      value: `${formatInt(high)} ${high === 1 ? 'episode' : 'episodes'}`,
      text: `adapt five or more chapters. The largest single count is ${formatInt(
        stats.max,
      )}, on episode ${formatInt(stats.maxEpisode)}.`,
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
