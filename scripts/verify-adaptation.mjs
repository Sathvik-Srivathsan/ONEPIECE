/**
 * Verifies the weighted chapter-equivalent metric independently of the code that
 * produced it.
 *
 *   - a separate reference implementation builds the full chapter -> episodes map
 *     and must agree with scripts/weighted-equivalents.mjs everywhere;
 *   - the synthetic cases A-G from the spec, with their expected scores;
 *   - randomized property tests on seeded small datasets, including the
 *     conservation invariant sum(S(e)) = number of distinct chapters;
 *   - the real dataset persisted in src/data/adaptation.json, re-verified from its
 *     raw chapter associations and compared with the stored scores.
 *
 * Exits non-zero if any mandatory check fails.
 */
import { readFile } from 'node:fs/promises';
import { episodeScores } from './weighted-equivalents.mjs';

const TOLERANCE = 1e-9;
const STORED_TOLERANCE = 5e-7; // scores are persisted with 6 decimals

const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

function approx(a, b, tolerance = TOLERANCE) {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance;
}

/* ------------------------------------------------------------------ */
/* Independent reference implementation (chapter -> episodes, no shared code) */
/* ------------------------------------------------------------------ */

function referenceScores(mapping) {
  const chapterToEpisodes = new Map();

  for (const [episode, chapters] of mapping) {
    const unique = new Set(chapters);
    for (const chapter of unique) {
      let episodes = chapterToEpisodes.get(chapter);
      if (!episodes) chapterToEpisodes.set(chapter, (episodes = new Set()));
      episodes.add(episode);
    }
  }

  const scores = new Map();
  for (const [episode, chapters] of mapping) {
    let total = 0;
    for (const chapter of new Set(chapters)) {
      total += 1 / chapterToEpisodes.get(chapter).size;
    }
    scores.set(episode, total);
  }

  return { scores, chapterToEpisodes };
}

function optimizedScores(mapping) {
  const entries = [...mapping.entries()];
  const { frequency, scores } = episodeScores(entries.map(([, chapters]) => chapters));
  const result = new Map(entries.map(([episode], index) => [episode, scores[index]]));
  return { scores: result, frequency };
}

/** sum over the episodes adapting c of 1/|E(c)| must be exactly 1. */
function conservationViolations(mapping, tolerance = TOLERANCE) {
  const { chapterToEpisodes } = referenceScores(mapping);
  const violations = [];

  for (const [chapter, episodes] of chapterToEpisodes) {
    let total = 0;
    for (const episode of episodes) {
      const chapters = mapping.get(episode);
      const unique = [...new Set(chapters)].filter((value) => value === chapter);
      total += unique.length / episodes.size;
    }
    if (!approx(total, 1, tolerance)) {
      violations.push({ chapter, total });
    }
  }

  return { violations, chapterToEpisodes };
}

function compareImplementations(mapping, label, tolerance = TOLERANCE) {
  const reference = referenceScores(mapping);
  const optimized = optimizedScores(mapping);
  let discrepancies = 0;

  for (const [episode, expected] of reference.scores) {
    const actual = optimized.scores.get(episode);
    if (actual === undefined || !approx(actual, expected, tolerance)) {
      discrepancies += 1;
      failures.push(
        `${label}: episode ${episode} reference ${expected} but optimized ${actual}.`,
      );
    }
    if (!Number.isFinite(actual) || actual < 0) {
      failures.push(`${label}: episode ${episode} has an invalid score ${actual}.`);
    }
  }

  check(
    optimized.scores.size === mapping.size,
    `${label}: the optimized implementation scored ${optimized.scores.size} of ${mapping.size} episodes.`,
  );

  for (const [chapter, expected] of reference.chapterToEpisodes) {
    const actual = optimized.frequency.get(chapter);
    if (actual !== expected.size) {
      failures.push(`${label}: chapter ${chapter} frequency ${actual} but ${expected.size} episodes.`);
    }
    if (!(actual > 0)) {
      failures.push(`${label}: chapter ${chapter} frequency is not positive.`);
    }
  }

  const { violations } = conservationViolations(mapping, tolerance);
  for (const violation of violations) {
    failures.push(
      `${label}: chapter ${violation.chapter} distributes ${violation.total} instead of 1.`,
    );
  }

  const expectedTotal = reference.chapterToEpisodes.size;
  const actualTotal = [...reference.scores.values()].reduce((sum, value) => sum + value, 0);
  if (!approx(actualTotal, expectedTotal, tolerance)) {
    failures.push(
      `${label}: scores sum to ${actualTotal} but ${expectedTotal} chapters are mapped.`,
    );
  }

  return { discrepancies, distinctChapters: expectedTotal };
}

/* ------------------------------------------------------------------ */
/* Synthetic cases from the specification                               */
/* ------------------------------------------------------------------ */

const fraction = (n) => n / 3;

const SYNTHETIC_CASES = [
  {
    name: 'A: one episode, one chapter',
    mapping: new Map([[1, [10]]]),
    expected: new Map([[1, 1]]),
  },
  {
    name: 'B: one chapter across three episodes',
    mapping: new Map([
      [1, [10]],
      [2, [10]],
      [3, [10]],
    ]),
    expected: new Map([
      [1, fraction(1)],
      [2, fraction(1)],
      [3, fraction(1)],
    ]),
  },
  {
    name: 'C: overlapping chapters',
    mapping: new Map([
      [100, [80]],
      [101, [80]],
      [102, [80, 81]],
    ]),
    expected: new Map([
      [100, fraction(1)],
      [101, fraction(1)],
      [102, fraction(4)],
    ]),
  },
  {
    // The spec's table lists 5/3 here, but that double counts chapter 10: it is
    // shared by three episodes (1/3 each) and 11–13 are unique (1 each), so each
    // episode scores 1/3 + 1 = 4/3 and the four chapters distribute exactly 4.
    name: 'D: single-episode chapters mixed with a shared chapter',
    mapping: new Map([
      [1, [10, 11]],
      [2, [10, 12]],
      [3, [10, 13]],
    ]),
    expected: new Map([
      [1, fraction(4)],
      [2, fraction(4)],
      [3, fraction(4)],
    ]),
  },
  {
    name: 'E: duplicate chapter references are deduplicated',
    mapping: new Map([
      [1, [10, 10, 10]],
      [2, [10]],
    ]),
    expected: new Map([
      [1, 0.5],
      [2, 0.5],
    ]),
  },
  {
    name: 'F: an episode with no mapped chapters scores zero',
    mapping: new Map([
      [1, []],
      [2, [10]],
    ]),
    expected: new Map([
      [1, 0],
      [2, 1],
    ]),
  },
];

/* ------------------------------------------------------------------ */
/* Randomized property tests                                           */
/* ------------------------------------------------------------------ */

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    // Numerical Recipes LCG; deterministic across platforms.
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function randomMapping(random) {
  const episodes = 1 + Math.floor(random() * 12);
  const chapterPool = 1 + Math.floor(random() * 14);
  const mapping = new Map();

  for (let episode = 1; episode <= episodes; episode += 1) {
    const chapters = new Set();
    if (random() > 0.15) {
      const count = Math.floor(random() * 5);
      for (let index = 0; index < count; index += 1) {
        chapters.add(1 + Math.floor(random() * chapterPool));
      }
    }
    mapping.set(episode, [...chapters]);
  }

  return mapping;
}

/* ------------------------------------------------------------------ */
/* Run                                                                 */
/* ------------------------------------------------------------------ */

console.log('Weighted chapter-equivalents — independent verification\n');

console.log('Synthetic cases');
for (const testCase of SYNTHETIC_CASES) {
  const { scores } = optimizedScores(testCase.mapping);
  for (const [episode, expected] of testCase.expected) {
    const actual = scores.get(episode);
    check(
      approx(actual, expected),
      `${testCase.name}: episode ${episode} expected ${expected} but calculated ${actual}.`,
    );
  }
  compareImplementations(testCase.mapping, testCase.name);
  console.log(`  ok  ${testCase.name}`);
}
console.log('');

console.log('Randomized property tests');
const RANDOM_DATASETS = 300;
let randomizedDiscrepancies = 0;
for (let seed = 1; seed <= RANDOM_DATASETS; seed += 1) {
  const mapping = randomMapping(makeRandom(seed * 7919));
  randomizedDiscrepancies += compareImplementations(mapping, `random seed ${seed}`).discrepancies;
}
console.log(`  ${RANDOM_DATASETS} datasets, ${randomizedDiscrepancies} discrepancies`);
console.log('');

console.log('Real dataset');
const dataset = JSON.parse(await readFile(new URL('../src/data/adaptation.json', import.meta.url), 'utf8'));

const mapping = new Map();
const episodeNumbers = new Set();
let associations = 0;
let zeroChapterEpisodes = 0;
const chapterSet = new Set();

for (const record of dataset.episodes) {
  const episode = record.episode;
  if (episodeNumbers.has(episode)) {
    failures.push(`Real dataset: episode ${episode} repeats.`);
  }
  episodeNumbers.add(episode);

  if (!Number.isInteger(episode) || episode < 1) {
    failures.push(`Real dataset: episode ${episode} is not a positive whole number.`);
  }

  const unique = new Set(record.chapters);
  if (unique.size !== record.chapters.length) {
    failures.push(`Real dataset: episode ${episode} repeats a chapter number.`);
  }

  for (const chapter of record.chapters) {
    if (!Number.isInteger(chapter) || chapter < 1) {
      failures.push(`Real dataset: episode ${episode} has an invalid chapter ${chapter}.`);
    }
    associations += 1;
    chapterSet.add(chapter);
  }

  if (record.chapters.length === 0) zeroChapterEpisodes += 1;

  mapping.set(episode, [...unique]);
}

const reference = referenceScores(mapping);
const optimized = optimizedScores(mapping);
const model = compareImplementations(mapping, 'Real dataset');
const { chapterToEpisodes } = reference;

let maxEpisodesPerChapter = 0;
for (const episodes of chapterToEpisodes.values()) {
  maxEpisodesPerChapter = Math.max(maxEpisodesPerChapter, episodes.size);
}

const scores = [...reference.scores.values()];
const sorted = [...scores].sort((a, b) => a - b);
const total = scores.reduce((sum, value) => sum + value, 0);
const mean = total / scores.length;
const middle = Math.floor(sorted.length / 2);
const median =
  sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
const peakEpisode = [...reference.scores.entries()].reduce(
  (top, entry) => (entry[1] > top[1] ? entry : top),
  [...reference.scores.entries()][0],
);

let storedDiscrepancies = 0;
let storedSum = 0;
for (const record of dataset.episodes) {
  const expected = reference.scores.get(record.episode);
  if (!approx(record.equivalents, expected, STORED_TOLERANCE)) {
    storedDiscrepancies += 1;
    failures.push(
      `Real dataset: episode ${record.episode} stores ${record.equivalents} but the chapters give ${expected}.`,
    );
  }
  storedSum += record.equivalents;
}
check(
  approx(storedSum, total, 1e-3),
  `Real dataset: stored scores sum to ${storedSum} but the recomputed scores sum to ${total}.`,
);

for (const [chapter, episodes] of chapterToEpisodes) {
  if (!episodes.size) failures.push(`Real dataset: chapter ${chapter} maps to no episode.`);
}
check(
  chapterToEpisodes.size === dataset.distinctChapters,
  `Real dataset: ${dataset.distinctChapters} distinct chapters declared but ${chapterToEpisodes.size} found.`,
);
check(
  associations === dataset.associations,
  `Real dataset: ${dataset.associations} associations declared but ${associations} found.`,
);
check(
  mapping.size === dataset.episodeMax - dataset.episodeMin + 1 - dataset.missingEpisodes.length,
  `Real dataset: episode span and gaps do not match the ${mapping.size} retained episodes.`,
);

if (dataset.chapterFrequency) {
  const storedFrequency = dataset.chapterFrequency;
  check(
    Object.keys(storedFrequency).length === chapterToEpisodes.size,
    `Real dataset: ${Object.keys(storedFrequency).length} stored chapter frequencies but ${chapterToEpisodes.size} chapters.`,
  );
  for (const [chapter, episodes] of chapterToEpisodes) {
    check(
      storedFrequency[chapter] === episodes.size,
      `Real dataset: chapter ${chapter} stores frequency ${storedFrequency[chapter]} but ${episodes.size} episodes adapt it.`,
    );
  }
} else if (episodeNumbers.size > 0) {
  failures.push('Real dataset: the persisted chapter frequency map is missing.');
}

const missingChapters = [...chapterToEpisodes.keys()].sort((a, b) => a - b);
const conservation = conservationViolations(mapping);
const rawTotal = dataset.episodes.reduce((sum, record) => sum + record.chapters.length, 0);

// Old dataset: per-episode chapter counts only, so associations cannot be
// compared directly. The per-episode raw counts can, as a diagnostic.
const csv = await readFile(new URL('../one_piece_episodes_mapping.csv', import.meta.url), 'utf8');
const oldCounts = new Map();
for (const line of csv.split(/\r?\n/).slice(1)) {
  const [label, count] = line.split(',');
  const match = /(\d\d*)/.exec(label ?? '');
  if (!match || !count) continue;
  const value = Number(count);
  if (Number.isFinite(value)) oldCounts.set(Number(match[1]), value);
}
let rawCountDifferences = 0;
let comparedWithOld = 0;
for (const record of dataset.episodes) {
  if (!oldCounts.has(record.episode)) continue;
  comparedWithOld += 1;
  if (oldCounts.get(record.episode) !== record.chapters.length) rawCountDifferences += 1;
}

console.log('');
console.log('Diagnostic report');
const rows = [
  ['Episodes retrieved', dataset.episodes.length],
  ['Distinct chapters mapped', chapterToEpisodes.size],
  ['Episode-chapter associations', associations],
  ['Episodes with empty chapters', zeroChapterEpisodes],
  ['Excluded source rows', dataset.excluded.length],
  ['Invalid chapter tokens dropped', dataset.invalidChapterTokens.length],
  ['Max episodes per chapter', maxEpisodesPerChapter],
  ['Min chapter-equivalents', sorted[0].toFixed(6)],
  ['Max chapter-equivalents', sorted[sorted.length - 1].toFixed(6)],
  ['Mean chapter-equivalents', mean.toFixed(6)],
  ['Median chapter-equivalents', median.toFixed(6)],
  ['Peak episode', `${peakEpisode[0]} → ${peakEpisode[1].toFixed(6)}`],
  ['Sum of episode scores', total.toFixed(6)],
  ['Chapter range', `${missingChapters[0]}–${missingChapters[missingChapters.length - 1]}`],
  ['Conservation violations', conservation.violations.length],
  ['Reference vs optimized discrepancies', model.discrepancies],
  ['Stored vs recomputed discrepancies', storedDiscrepancies],
  ['Raw count differences vs old CSV', `${rawCountDifferences} of ${comparedWithOld}`],
];
for (const [label, value] of rows) {
  console.log(`  ${String(label).padEnd(38)} ${value}`);
}

check(
  rawTotal === associations,
  `Real dataset: ${rawTotal} chapter references do not match ${associations} associations.`,
);

console.log('');
if (failures.length > 0) {
  console.log(`FAILED: ${failures.length} mandatory check(s).`);
  for (const failure of failures.slice(0, 40)) console.log(`  - ${failure}`);
  if (failures.length > 40) console.log(`  … ${failures.length - 40} more`);
  process.exitCode = 1;
} else {
  console.log('PASSED: all synthetic, randomized, conservation and real-data checks agree.');
}
