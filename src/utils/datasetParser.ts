import type {
  Dataset,
  DuplicateGroup,
  EpisodeRecord,
  InvalidChapterToken,
  RejectedRow,
} from '../types/episode';

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataError';
  }
}

interface RawEpisode {
  episode?: unknown;
  rawChapter?: unknown;
  chapters?: unknown;
  equivalents?: unknown;
  title?: unknown;
  airDate?: unknown;
}

interface RawPayload {
  source?: unknown;
  season?: unknown;
  fetchedAt?: unknown;
  rawRowCount?: unknown;
  dedupedChapterTokens?: unknown;
  invalidChapterTokens?: unknown;
  excluded?: unknown;
  episodes?: unknown;
}

function asPositiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}

function asChapterList(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;

  const chapters: number[] = [];
  for (const item of value) {
    const chapter = asPositiveInt(item);
    if (chapter === null) return null;
    chapters.push(chapter);
  }

  const unique = new Set(chapters);
  if (unique.size !== chapters.length) return null;
  return [...unique].sort((a, b) => a - b);
}

/**
 * Reads the prepared mapping (scripts/build-adaptation-data.mjs) and re-checks it
 * before anything is drawn. The weighting is verified here as well: every chapter
 * must hand out exactly one chapter-equivalent across the episodes that adapt it.
 */
export function buildDataset(payload: unknown, fallbackLabel: string): Dataset {
  if (!payload || typeof payload !== 'object') {
    throw new DataError('The mapping file did not contain an object.');
  }

  const raw = payload as RawPayload;
  if (!Array.isArray(raw.episodes) || raw.episodes.length === 0) {
    throw new DataError('The mapping file did not contain any episode records.');
  }

  const records: EpisodeRecord[] = [];
  const rejected: RejectedRow[] = [];
  const seen = new Map<number, EpisodeRecord>();
  const rowsByEpisode = new Map<number, number[]>();

  raw.episodes.forEach((entry, index) => {
    const row = index + 1;
    const item = (entry ?? {}) as RawEpisode;
    const rawEpisode = typeof item.episode === 'number' ? String(item.episode) : '';
    const rawChapter = typeof item.rawChapter === 'string' ? item.rawChapter : '';
    const episode = asPositiveInt(item.episode);
    const chapters = asChapterList(item.chapters);
    const equivalents = typeof item.equivalents === 'number' ? item.equivalents : NaN;
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const airDate =
      typeof item.airDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.airDate)
        ? item.airDate
        : null;

    if (episode === null) {
      rejected.push({
        row,
        rawEpisode,
        rawChapter,
        reason: 'malformed-episode',
        detail: `“${rawEpisode}” is not a readable episode number, so it was excluded rather than guessed.`,
      });
      return;
    }

    if (!chapters) {
      rejected.push({
        row,
        rawEpisode,
        rawChapter,
        reason: 'unreadable-chapters',
        detail: 'The chapter list is not a unique list of positive whole chapter numbers.',
      });
      return;
    }

    if (!Number.isFinite(equivalents) || equivalents < 0) {
      rejected.push({
        row,
        rawEpisode,
        rawChapter,
        reason: 'unreadable-chapters',
        detail: 'The chapter-equivalent score is not a readable non-negative number.',
      });
      return;
    }

    rowsByEpisode.set(episode, [...(rowsByEpisode.get(episode) ?? []), row]);

    const existing = seen.get(episode);
    if (existing) {
      rejected.push({
        row,
        rawEpisode,
        rawChapter,
        reason: 'duplicate-episode',
        detail: `Episode ${episode} already appears on row ${existing.row}. This conflicting record was excluded.`,
      });
      return;
    }

    const record: EpisodeRecord = {
      episode,
      equivalents,
      chapters,
      title,
      airDate,
      rawEpisode,
      rawChapter,
      row,
    };
    seen.set(episode, record);
    records.push(record);
  });

  records.sort((a, b) => a.episode - b.episode);

  if (records.length === 0) {
    throw new DataError('No episode record passed validation.');
  }

  // Reverse mapping, used to verify the weighted scores.
  const chapterToEpisodes = new Map<number, Set<number>>();
  for (const record of records) {
    for (const chapter of record.chapters) {
      const episodes = chapterToEpisodes.get(chapter);
      if (episodes) episodes.add(record.episode);
      else chapterToEpisodes.set(chapter, new Set([record.episode]));
    }
  }

  for (const record of records) {
    let expected = 0;
    for (const chapter of record.chapters) {
      expected += 1 / chapterToEpisodes.get(chapter)!.size;
    }

    if (Math.abs(expected - record.equivalents) > 1e-4) {
      throw new DataError(
        `Episode ${record.episode} carries ${record.equivalents} chapter-equivalents but its chapters give ${expected.toFixed(6)}.`,
      );
    }
  }

  for (const [episode, rows] of rowsByEpisode) {
    if (rows.length > 1) {
      const kept = seen.get(episode);
      if (!kept || kept.row !== rows[0]) {
        throw new DataError(`Episode ${episode} has conflicting rows that were not resolved.`);
      }
    }
  }

  const duplicates: DuplicateGroup[] = [...rowsByEpisode.entries()]
    .filter(([, rows]) => rows.length > 1)
    .map(([episode, rows]) => ({ episode, rows, keptRow: rows[0] }));

  const invalidChapterTokens: InvalidChapterToken[] = [];
  if (Array.isArray(raw.invalidChapterTokens)) {
    for (const item of raw.invalidChapterTokens) {
      const token = (item ?? {}) as InvalidChapterToken;
      if (typeof token.token === 'string' && typeof token.episode === 'number') {
        invalidChapterTokens.push({
          episode: token.episode,
          rawChapter: typeof token.rawChapter === 'string' ? token.rawChapter : '',
          token: token.token,
        });
      }
    }
  }

  // Rows the source could not read at all are kept in the report, never guessed at.
  if (Array.isArray(raw.excluded)) {
    for (const item of raw.excluded) {
      const entry = (item ?? {}) as {
        row?: unknown;
        rawNumber?: unknown;
        rawChapter?: unknown;
        reason?: unknown;
      };
      const reason = typeof entry.reason === 'string' ? entry.reason : '';
      rejected.push({
        row: typeof entry.row === 'number' ? entry.row : rejected.length + 1,
        rawEpisode: typeof entry.rawNumber === 'string' ? entry.rawNumber : '',
        rawChapter: typeof entry.rawChapter === 'string' ? entry.rawChapter : '',
        reason: reason.startsWith('duplicate') ? 'duplicate-episode' : 'unreadable-chapters',
        detail: reason || 'The row could not be read.',
      });
    }
    rejected.sort((a, b) => a.row - b.row);
  }

  const episodeNumbers = new Set(records.map((record) => record.episode));
  const episodeMin = records[0].episode;
  const episodeMax = records[records.length - 1].episode;

  const categories: number[] = [];
  const missingEpisodes: number[] = [];
  for (let episode = episodeMin; episode <= episodeMax; episode += 1) {
    categories.push(episode);
    if (!episodeNumbers.has(episode)) missingEpisodes.push(episode);
  }

  const chapterNumbers = [...chapterToEpisodes.keys()].sort((a, b) => a - b);

  return {
    records,
    rejected,
    duplicates,
    invalidChapterTokens,
    dedupedChapterTokens:
      typeof raw.dedupedChapterTokens === 'number' && raw.dedupedChapterTokens >= 0
        ? raw.dedupedChapterTokens
        : 0,
    rawRowCount:
      typeof raw.rawRowCount === 'number' && raw.rawRowCount >= records.length
        ? raw.rawRowCount
        : records.length,
    sourceLabel: typeof raw.source === 'string' && raw.source ? raw.source : fallbackLabel,
    sourceUrl: typeof raw.source === 'string' ? raw.source : '—',
    season: typeof raw.season === 'string' ? raw.season : '—',
    fetchedAt: typeof raw.fetchedAt === 'string' ? raw.fetchedAt : null,
    episodeMin,
    episodeMax,
    categories,
    missingEpisodes,
    distinctChapters: chapterNumbers.length,
    chapterMin: chapterNumbers[0],
    chapterMax: chapterNumbers[chapterNumbers.length - 1],
  };
}
