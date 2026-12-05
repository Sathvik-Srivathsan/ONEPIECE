/**
 * Builds the episode-to-chapter dataset used by the archive.
 *
 * Source: https://api.api-onepiece.com/v2/episodes/en
 * Every episode carries a `chapter` string such as "Chap 3-4-5" or "Ch. 1146".
 *
 * The dataset stores, for every episode, the actual manga chapter numbers it
 * adapts, plus its weighted chapter-equivalent score:
 *
 *   w(c) = 1 / |E(c)|                       (one chapter spread over every episode that adapts it)
 *   S(e) = sum over c in C(e) of w(c)         (an episode's chapter-equivalents)
 *
 * No mapping is invented: if the source does not expose a readable chapter list
 * the episode is recorded as excluded rather than guessed at.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { episodeScores } from './weighted-equivalents.mjs';

const SOURCE = 'https://api.api-onepiece.com/v2/episodes/en';
const OUTPUT = resolve('src/data/adaptation.json');

const CHAPTER_PREFIX = /^\s*(?:chapters?|chaps?|ch|cap)\.?\s*/i;
const EPISODE_NUMBER = /(\d{1,5})/;
const DIGITS = /\d{1,5}/g;
// The manga is nowhere near this many chapters, so a larger number is a typo in
// the source and is reported rather than counted.
const MAX_CHAPTER = 1200;

function readChapters(raw) {
  const body = raw.replace(CHAPTER_PREFIX, '');
  const tokens = body.match(DIGITS) ?? [];
  const chapters = new Set();
  const invalid = [];
  for (const token of tokens) {
    const value = Number(token);
    if (!Number.isInteger(value) || value < 1 || value > MAX_CHAPTER) {
      invalid.push(token);
      continue;
    }
    chapters.add(value);
  }
  return { chapters: [...chapters].sort((a, b) => a - b), invalid };
}

async function main() {
  const response = await fetch(SOURCE, { headers: { accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`The source answered HTTP ${response.status}.`);
  }

  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('The source did not return a list of episodes.');
  }

  const excluded = [];
  const invalidChapterTokens = [];
  const seenEpisodes = new Map();
  const byEpisode = new Map();
  let duplicateChapterTokens = 0;

  for (const [index, row] of rows.entries()) {
    const sourceRow = index + 1;
    const rawNumber = String(row.number ?? '').trim();
    const numberMatch = EPISODE_NUMBER.exec(rawNumber);
    if (!numberMatch) {
      excluded.push({ row: sourceRow, rawNumber, rawChapter: row.chapter ?? '', reason: 'unreadable episode number' });
      continue;
    }

    const episode = Number(numberMatch[1]);
    if (seenEpisodes.has(episode)) {
      excluded.push({
        row: sourceRow,
        rawNumber,
        rawChapter: row.chapter ?? '',
        reason: `duplicate episode number (the first row was kept)`,
      });
      continue;
    }
    seenEpisodes.set(episode, row.id ?? rawNumber);

    const rawChapter = String(row.chapter ?? '').trim();
    const parsed = readChapters(rawChapter);
    const chapters = parsed.chapters;

    if (rawChapter !== '' && parsed.chapters.length === 0 && parsed.invalid.length === 0) {
      excluded.push({ row: sourceRow, rawNumber, rawChapter, reason: 'the chapter list could not be read' });
      continue;
    }

    for (const token of parsed.invalid) {
      invalidChapterTokens.push({ episode, rawChapter, token });
    }

    if (rawChapter !== '' && chapters.length === 0) {
      excluded.push({ row: sourceRow, rawNumber, rawChapter, reason: 'the chapter list could not be read' });
      continue;
    }

    const tokenCount = (rawChapter.replace(CHAPTER_PREFIX, '').match(DIGITS) ?? []).length;
    duplicateChapterTokens += Math.max(0, tokenCount - chapters.length - parsed.invalid.length);

    // The title and first air date come from the same source row, so the table
    // can show them without a second request. An unreadable date stays empty,
    // never guessed at.
    const title = typeof row.title === 'string' ? row.title.trim() : '';
    const rawRelease = typeof row.release_date === 'string' ? row.release_date.trim() : '';
    const airDate = /^\d{4}-\d{2}-\d{2}$/.test(rawRelease) ? rawRelease : '';

    byEpisode.set(episode, { episode, rawChapter, chapters, title, airDate });
  }

  // Reverse mapping: chapter -> distinct episodes that adapt it.
  const chapterToEpisodes = new Map();
  for (const entry of byEpisode.values()) {
    for (const chapter of entry.chapters) {
      const episodes = chapterToEpisodes.get(chapter);
      if (episodes) episodes.add(entry.episode);
      else chapterToEpisodes.set(chapter, new Set([entry.episode]));
    }
  }

  // Two passes over the chapter frequency only: O(A) in associations. The
  // reverse mapping above is kept for validation, never for the scores.
  const { frequency, scores } = episodeScores(
    [...byEpisode.values()].map((entry) => entry.chapters),
  );

  const episodes = [...byEpisode.values()]
    .map((entry, index) => ({
      episode: entry.episode,
      rawChapter: entry.rawChapter,
      chapters: entry.chapters,
      equivalents: Number(scores[index].toFixed(6)),
      title: entry.title,
      airDate: entry.airDate,
    }))
    .sort((a, b) => a.episode - b.episode);

  // Validation.
  const problems = [];
  const episodeNumbers = new Set();
  const chapterWeightTotals = new Map();
  let associations = 0;
  let dedupedChapters = 0;

  for (const entry of episodes) {
    if (episodeNumbers.has(entry.episode)) problems.push(`Episode ${entry.episode} repeats.`);
    episodeNumbers.add(entry.episode);

    if (!/^\d+$/.test(String(entry.episode)) || entry.episode < 1) {
      problems.push(`Episode ${entry.episode} is not a positive integer.`);
    }

    const unique = new Set(entry.chapters);
    if (unique.size !== entry.chapters.length) {
      problems.push(`Episode ${entry.episode} repeats a chapter number.`);
    }

    for (const chapter of entry.chapters) {
      if (!Number.isInteger(chapter) || chapter < 1) {
        problems.push(`Episode ${entry.episode} has an invalid chapter ${chapter}.`);
      }
      associations += 1;
      const episodesForChapter = chapterToEpisodes.get(chapter);
      if (!episodesForChapter || episodesForChapter.size === 0) {
        problems.push(`Chapter ${chapter} has no associated episode.`);
      }
      chapterWeightTotals.set(
        chapter,
        (chapterWeightTotals.get(chapter) ?? 0) + 1 / episodesForChapter.size,
      );
      dedupedChapters += 1;
    }
  }

  let minChapter = Infinity;
  let maxChapter = -Infinity;
  for (const chapter of chapterToEpisodes.keys()) {
    minChapter = Math.min(minChapter, chapter);
    maxChapter = Math.max(maxChapter, chapter);
  }

  for (const chapter of chapterToEpisodes.keys()) {
    const episodesForChapter = chapterToEpisodes.get(chapter);
    if (episodesForChapter.size === 0) problems.push(`Chapter ${chapter} maps to no episode.`);
    const total = chapterWeightTotals.get(chapter) ?? 0;
    if (Math.abs(total - 1) > 1e-9) {
      problems.push(`Chapter ${chapter} distributes ${total} equivalents instead of 1.`);
    }
  }

  const totalEquivalents = episodes.reduce((sum, entry) => sum + entry.equivalents, 0);
  // Every score is stored to 6 decimals, so the sum may drift by that rounding.
  if (Math.abs(totalEquivalents - chapterToEpisodes.size) > 1e-3) {
    problems.push(
      `The scores add up to ${totalEquivalents}, but ${chapterToEpisodes.size} chapters are mapped.`,
    );
  }

  const episodeMin = episodes.length > 0 ? episodes[0].episode : 0;
  const episodeMax = episodes.length > 0 ? episodes[episodes.length - 1].episode : 0;
  const missingEpisodes = [];
  for (let episode = episodeMin; episode <= episodeMax; episode += 1) {
    if (!episodeNumbers.has(episode)) missingEpisodes.push(episode);
  }

  const zeroEpisodes = episodes.filter((entry) => entry.chapters.length === 0).length;
  const missingTitles = episodes.filter((entry) => entry.title === '').length;
  const missingAirDates = episodes.filter((entry) => entry.airDate === '').length;
  const maxEntry = episodes.reduce(
    (top, entry) => (entry.equivalents > top.equivalents ? entry : top),
    episodes[0] ?? { equivalents: 0, episode: 0 },
  );

  // The frequency map is kept alongside the scores so the weighting can be
  // audited without the source response.
  const chapterFrequency = {};
  for (const chapter of [...frequency.keys()].sort((a, b) => a - b)) {
    chapterFrequency[chapter] = frequency.get(chapter);
  }

  if (problems.length > 0) {
    throw new Error(`Validation failed:\n  - ${problems.slice(0, 20).join('\n  - ')}`);
  }

  const dataset = {
    version: 1,
    source: SOURCE,
    season: 'Toei anime (1999–)',
    fetchedAt: new Date().toISOString(),
    episodeMin,
    episodeMax,
    rawRowCount: rows.length,
    associations,
    distinctChapters: chapterToEpisodes.size,
    totalEquivalents: Number(totalEquivalents.toFixed(6)),
    chapterRange: { min: minChapter, max: maxChapter },
    chapterFrequency,
    dedupedChapterTokens: duplicateChapterTokens,
    invalidChapterTokens,
    missingEpisodes,
    excluded,
    episodes,
  };

  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(dataset)}\n`, 'utf8');

  console.log(`Wrote ${OUTPUT}`);
  console.log(`  episodes            ${episodes.length} (${episodeMin}–${episodeMax})`);
  console.log(`  raw rows            ${rows.length}`);
  console.log(`  excluded            ${excluded.length}`);
  console.log(`  associations        ${associations}`);
  console.log(`  distinct chapters   ${chapterToEpisodes.size} (${minChapter}–${maxChapter})`);
  console.log(`  total equivalents   ${totalEquivalents.toFixed(3)}`);
  console.log(`  duplicate tokens    ${duplicateChapterTokens}`);
  console.log(`  invalid tokens      ${invalidChapterTokens.length}`);
  console.log(`  zero-chapter eps    ${zeroEpisodes}`);
  console.log(`  missing titles      ${missingTitles}`);
  console.log(`  missing air dates   ${missingAirDates}`);
  console.log(`  missing episodes    ${missingEpisodes.length}`);
  console.log(`  peak episode        ${maxEntry.episode} → ${maxEntry.equivalents}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
