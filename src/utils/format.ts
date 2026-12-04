const integerFormatter = new Intl.NumberFormat('en-US');
const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
});

export function formatInt(value: number): string {
  return Number.isFinite(value) ? integerFormatter.format(value) : '—';
}

export function formatMean(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '—';
}

/** A chapter-equivalent: whole values stay whole, fractions keep two decimals. */
export function formatEquivalent(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value - Math.round(value)) < 1e-9) return integerFormatter.format(Math.round(value));
  return value.toFixed(2);
}

export function formatPercent(value: number): string {
  return Number.isFinite(value) ? percentFormatter.format(value) : '—';
}

export function formatIndex(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatChapterList(chapters: number[]): string {
  if (chapters.length === 0) return 'none';
  if (chapters.length <= 5) return chapters.map((chapter) => formatInt(chapter)).join(', ');
  return `${chapters
    .slice(0, 4)
    .map((chapter) => formatInt(chapter))
    .join(', ')} +${chapters.length - 4} more`;
}

export function formatEpisodeList(episodes: number[]): string {
  if (episodes.length === 0) return 'none';
  if (episodes.length <= 3) return episodes.map((episode) => formatInt(episode)).join(', ');
  return `${episodes
    .slice(0, 3)
    .map((episode) => formatInt(episode))
    .join(', ')} +${episodes.length - 3} more`;
}
