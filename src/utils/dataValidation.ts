const EPISODE_PATTERN = /^(?:n\s*[°º]|no\.?|ep\.?)?\s*(\d{1,4})$/i;
const CHAPTER_PATTERN = /^\d{1,4}$/;

export class CsvDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvDataError';
  }
}

export interface EpisodeToken {
  value: number;
  /** The token used a prefix such as “n°” or extra whitespace instead of a bare number. */
  prefixed: boolean;
}

export function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function parseEpisodeToken(raw: string): EpisodeToken | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const normalized = trimmed.replace(/\s+/g, ' ');
  const match = EPISODE_PATTERN.exec(normalized);
  if (!match) return null;

  const value = Number(match[1]);
  if (!Number.isInteger(value) || value <= 0) return null;

  return { value, prefixed: normalized !== String(value) };
}

export function parseChapterToken(raw: string): number | null {
  const trimmed = raw.trim();
  if (!CHAPTER_PATTERN.test(trimmed)) return null;

  const value = Number(trimmed);
  return Number.isInteger(value) && value >= 0 ? value : null;
}
