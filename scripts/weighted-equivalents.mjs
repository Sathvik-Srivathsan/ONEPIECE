/**
 * Weighted chapter-equivalents.
 *
 * A manga chapter c contributes 1/|E(c)| to every episode that adapts it, so each
 * chapter hands out exactly one chapter-equivalent across the whole series and no
 * chapter is counted twice:
 *
 *   w(c) = 1 / |E(c)|            (episodes that adapt c)
 *   S(e) = sum over c in C(e) of w(c)
 *
 * Only the chapter frequency is needed, so this is a two-pass algorithm:
 * O(E + A) time, O(C) extra space, where A is the number of distinct
 * episode-chapter associations. It never builds a full reverse mapping.
 *
 * The independent reference implementation used to test this one lives in
 * scripts/verify-adaptation.mjs and deliberately does not share this code.
 */

/** Pass 1: how many distinct episodes adapt each chapter. */
export function chapterFrequency(episodeChapterLists) {
  const frequency = new Map();

  for (const chapters of episodeChapterLists) {
    // A chapter repeated inside one episode must only count once, so it is
    // deduplicated before the frequency is incremented.
    for (const chapter of new Set(chapters)) {
      frequency.set(chapter, (frequency.get(chapter) ?? 0) + 1);
    }
  }

  return frequency;
}

/**
 * Passes 1 and 2. `scores[i]` belongs to `episodeChapterLists[i]`, so the caller
 * keeps its own episode order and nothing here needs episode numbers.
 */
export function episodeScores(episodeChapterLists) {
  const frequency = chapterFrequency(episodeChapterLists);

  const scores = episodeChapterLists.map((chapters) => {
    let total = 0;
    for (const chapter of new Set(chapters)) {
      const episodes = frequency.get(chapter);
      if (!episodes) {
        throw new Error(`Chapter ${chapter} has no frequency, so it was never counted.`);
      }
      total += 1 / episodes;
    }
    return total;
  });

  return { frequency, scores };
}
