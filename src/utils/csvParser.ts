import Papa from 'papaparse';
import type { Dataset, DuplicateGroup, EpisodeRecord, RejectedRow } from '../types/episode';
import { CsvDataError, normalizeKey, parseChapterToken, parseEpisodeToken } from './dataValidation';

export function parseEpisodeCsv(text: string, sourceLabel: string): Dataset {
  if (!text.trim()) {
    throw new CsvDataError('The mapping file is empty.');
  }

  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  const columns = (parsed.meta.fields ?? []).filter((field) => field.trim().length > 0);
  const episodeField = columns.find((field) => normalizeKey(field) === 'episode number');
  const chapterField = columns.find((field) => normalizeKey(field) === 'chapter count');

  if (!episodeField || !chapterField) {
    const found = columns.length > 0 ? columns.map((column) => `“${column}”`).join(', ') : 'no columns';
    throw new CsvDataError(
      `Expected the columns “Episode Number” and “Chapter Count” but the file provides ${found}.`,
    );
  }

  const syntaxErrors = parsed.errors.filter(
    (error) => error.type === 'Quotes' || error.type === 'Delimiter',
  );
  if (syntaxErrors.length > 0) {
    throw new CsvDataError(
      `The mapping file could not be read reliably: ${syntaxErrors[0].message}.`,
    );
  }

  const records: EpisodeRecord[] = [];
  const rejected: RejectedRow[] = [];
  const keptByEpisode = new Map<number, EpisodeRecord>();
  const rowsByEpisode = new Map<number, number[]>();
  let prefixedEpisodeCount = 0;

  parsed.data.forEach((row, index) => {
    const rowNumber = index + 2;
    const rawEpisode = (row[episodeField] ?? '').trim();
    const rawChapters = (row[chapterField] ?? '').trim();

    if (!rawEpisode && !rawChapters) {
      return;
    }

    if (!rawEpisode) {
      rejected.push({
        row: rowNumber,
        rawEpisode,
        rawChapters,
        reason: 'missing-episode',
        detail: 'The episode number is empty.',
      });
      return;
    }

    const episodeToken = parseEpisodeToken(rawEpisode);
    if (!episodeToken) {
      rejected.push({
        row: rowNumber,
        rawEpisode,
        rawChapters,
        reason: 'malformed-episode',
        detail: `“${rawEpisode}” is not a readable episode number, so it was excluded rather than guessed.`,
      });
      return;
    }

    if (!rawChapters) {
      rejected.push({
        row: rowNumber,
        rawEpisode,
        rawChapters,
        reason: 'missing-chapters',
        detail: 'The chapter count is empty. It is not treated as zero.',
      });
      return;
    }

    const chapters = parseChapterToken(rawChapters);
    if (chapters === null) {
      rejected.push({
        row: rowNumber,
        rawEpisode,
        rawChapters,
        reason: 'malformed-chapters',
        detail: `“${rawChapters}” is not a whole, non-negative chapter count.`,
      });
      return;
    }

    const episode = episodeToken.value;
    rowsByEpisode.set(episode, [...(rowsByEpisode.get(episode) ?? []), rowNumber]);

    const existing = keptByEpisode.get(episode);
    if (existing) {
      rejected.push({
        row: rowNumber,
        rawEpisode,
        rawChapters,
        reason: 'duplicate-episode',
        detail: `Episode ${episode} already appears on row ${existing.row}. This conflicting record was excluded.`,
      });
      return;
    }

    const record: EpisodeRecord = {
      episode,
      chapters,
      rawEpisode,
      rawChapters,
      row: rowNumber,
      prefixed: episodeToken.prefixed,
    };

    keptByEpisode.set(episode, record);
    records.push(record);
    if (episodeToken.prefixed) {
      prefixedEpisodeCount += 1;
    }
  });

  records.sort((a, b) => a.episode - b.episode);

  const duplicates: DuplicateGroup[] = [...rowsByEpisode.entries()]
    .filter(([, rows]) => rows.length > 1)
    .map(([episode, rows]) => ({ episode, rows, keptRow: rows[0] }));

  const episodeMin = records.length > 0 ? records[0].episode : 0;
  const episodeMax = records.length > 0 ? records[records.length - 1].episode : 0;

  const categories: number[] = [];
  const missingEpisodes: number[] = [];
  for (let episode = episodeMin; episode <= episodeMax; episode += 1) {
    categories.push(episode);
    if (!keptByEpisode.has(episode)) {
      missingEpisodes.push(episode);
    }
  }

  return {
    records,
    rejected,
    duplicates,
    rawRowCount: parsed.data.length,
    columns,
    prefixedEpisodeCount,
    episodeMin,
    episodeMax,
    categories,
    missingEpisodes,
    sourceLabel,
  };
}
