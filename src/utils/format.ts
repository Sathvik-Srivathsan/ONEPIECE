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

export function formatPercent(value: number): string {
  return Number.isFinite(value) ? percentFormatter.format(value) : '—';
}

export function formatIndex(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatEpisodeList(episodes: number[]): string {
  if (episodes.length === 0) return 'none';
  if (episodes.length <= 3) return episodes.map((episode) => formatInt(episode)).join(', ');
  return `${episodes.slice(0, 3).map((episode) => formatInt(episode)).join(', ')} +${episodes.length - 3} more`;
}
