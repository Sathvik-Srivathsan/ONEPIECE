import { useEffect, useMemo, useRef, useState } from 'react';
import type { EpisodeRecord } from '../types/episode';
import {
  formatAirDate,
  formatChapterList,
  formatEquivalent,
  formatInt,
} from '../utils/format';
import { SectionHead } from './SectionHead';

type SortKey = 'episode' | 'equivalents';
type SortDirection = 'asc' | 'desc';

interface EpisodeExplorerProps {
  records: EpisodeRecord[];
  /** The episode last hovered in the chart; its row is paged into view here. */
  focusEpisode: number | null;
}

const PER_PAGE = 20;

function flagFor(record: EpisodeRecord): { text: string; className: string } {
  if (record.chapters.length === 0) return { text: 'zero', className: 'flag--zero' };
  if (record.equivalents >= 3) return { text: 'high', className: 'flag--outlier' };
  return { text: '—', className: '' };
}

export function EpisodeExplorer({ records, focusEpisode }: EpisodeExplorerProps) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: 'episode',
    direction: 'asc',
  });
  const [page, setPage] = useState(1);

  const trimmed = query.trim();
  const digits = trimmed.replace(/[^0-9]/g, '');

  const filtered = useMemo(() => {
    if (!trimmed) return records;
    if (!digits) return [];
    return records.filter((record) => String(record.episode).includes(digits));
  }, [records, trimmed, digits]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const primary =
        sort.key === 'episode' ? a.episode - b.episode : a.equivalents - b.equivalents;
      if (primary !== 0) return sort.direction === 'asc' ? primary : -primary;
      return a.episode - b.episode;
    });
    return copy;
  }, [filtered, sort]);

  useEffect(() => {
    setPage(1);
  }, [query, sort]);

  // Hovering a point in the chart pages this table to that episode once, so the
  // row it highlights is on screen when the reader scrolls down to it.
  const focusIndex = useMemo(
    () =>
      focusEpisode === null
        ? -1
        : sorted.findIndex((record) => record.episode === focusEpisode),
    [focusEpisode, sorted],
  );
  const lastFocus = useRef<number | null>(null);

  useEffect(() => {
    if (focusEpisode === null || focusEpisode === lastFocus.current) return;
    lastFocus.current = focusEpisode;
    if (focusIndex >= 0) setPage(Math.floor(focusIndex / PER_PAGE) + 1);
  }, [focusEpisode, focusIndex]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const startIndex = (currentPage - 1) * PER_PAGE;
  const rows = sorted.slice(startIndex, startIndex + PER_PAGE);

  const exactMatch = useMemo(
    () => (digits ? records.find((record) => String(record.episode) === digits) ?? null : null),
    [digits, records],
  );

  const toggleSort = (key: SortKey) => {
    setSort((previous) =>
      previous.key === key
        ? { key, direction: previous.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'episode' ? 'asc' : 'desc' },
    );
  };

  const ariaSort = (key: SortKey) =>
    sort.key === key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none';

  const iconFor = (key: SortKey) => {
    if (sort.key !== key) return '↕';
    return sort.direction === 'asc' ? '↑' : '↓';
  };

  const rangeStart = sorted.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PER_PAGE, sorted.length);

  return (
    <section className="section" id="explorer">
      <div className="shell">
        <SectionHead
          index="04"
          label="Episode Data Explorer"
          title="Look up any single episode"
          lede="The chart is only one way into the data. Search an episode number, sort by score, and read each episode's title, first air date and the exact manga chapters behind every validated record."
        />

        <div className="table-panel">
          <div className="table-panel__head">
            <label className="search">
              <span className="search__label">Search by episode number</span>
              <input
                className="search__input"
                type="search"
                inputMode="numeric"
                placeholder="e.g. 504"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <p className="table-panel__count">
              {formatInt(sorted.length)} {sorted.length === 1 ? 'row' : 'rows'}
              {trimmed ? ` matching “${trimmed}”` : ''}
              {focusEpisode !== null
                ? ` · chart hover: EP ${formatInt(focusEpisode)}`
                : ''}
            </p>
          </div>

          {exactMatch ? (
            <p className="table-panel__match">
              Exact match: episode <strong>{formatInt(exactMatch.episode)}</strong> scores{' '}
              <strong>{formatEquivalent(exactMatch.equivalents)}</strong> chapter-equivalents from{' '}
              {exactMatch.chapters.length === 0
                ? 'no manga chapters'
                : `chapter${exactMatch.chapters.length === 1 ? '' : 's'} ${formatChapterList(
                    exactMatch.chapters,
                  )}`}
              .
            </p>
          ) : null}

          {rows.length === 0 ? (
            <div className="table-empty">
              <p className="table-empty__title">
                {trimmed ? `No episode matches “${trimmed}”` : 'No records to show'}
              </p>
              <p className="table-empty__body">
                {trimmed && !digits
                  ? 'Search by episode number, for example 504 or 1019.'
                  : `Episodes are numbered from ${formatInt(records[0]?.episode ?? 0)} to ${formatInt(
                      records[records.length - 1]?.episode ?? 0,
                    )}. Clear the search to see every validated record.`}
              </p>
              {trimmed ? (
                <button type="button" className="btn btn--ghost" onClick={() => setQuery('')}>
                  Clear search
                </button>
              ) : null}
            </div>
          ) : (
            <div className="table-wrap">
              <table className="episode-table">
                <caption className="sr-only">
                  Validated episode records with their titles, first air dates,
                  chapter-equivalents and manga chapter numbers
                </caption>
                <thead>
                  <tr>
                    <th scope="col" aria-sort={ariaSort('episode')}>
                      <button type="button" className="th-sort" onClick={() => toggleSort('episode')}>
                        Episode
                        <span className="th-sort__icon" aria-hidden="true">
                          {iconFor('episode')}
                        </span>
                      </button>
                    </th>
                    <th scope="col">Title</th>
                    <th scope="col">First aired</th>
                    <th scope="col" aria-sort={ariaSort('equivalents')}>
                      <button
                        type="button"
                        className="th-sort"
                        onClick={() => toggleSort('equivalents')}
                      >
                        Chapter-equivalents
                        <span className="th-sort__icon" aria-hidden="true">
                          {iconFor('equivalents')}
                        </span>
                      </button>
                    </th>
                    <th scope="col">Manga chapters</th>
                    <th scope="col" className="th-narrow">
                      Note
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((record) => {
                    const flag = flagFor(record);
                    const isMatch = Boolean(digits) && String(record.episode) === digits;
                    const isFocus = focusEpisode === record.episode;
                    const className = [
                      isMatch ? 'is-match' : '',
                      isFocus ? 'is-focus' : '',
                    ]
                      .filter(Boolean)
                      .join(' ');

                    return (
                      <tr key={record.episode} className={className || undefined}>
                        <td className="cell-episode">{formatInt(record.episode)}</td>
                        <td className="cell-title" title={record.title || undefined}>
                          {record.title || '—'}
                        </td>
                        <td className="cell-air">{formatAirDate(record.airDate)}</td>
                        <td className="cell-chapters">{formatEquivalent(record.equivalents)}</td>
                        <td className="cell-chapter-list">{formatChapterList(record.chapters)}</td>
                        <td className="cell-flag">
                          <span className={flag.className}>{flag.text}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <footer className="table-panel__foot">
            <p className="table-panel__range">
              {sorted.length === 0
                ? 'No rows'
                : `Rows ${formatInt(rangeStart)}–${formatInt(rangeEnd)} of ${formatInt(
                    sorted.length,
                  )}`}
            </p>
            <div className="pager">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage <= 1}
              >
                Previous
              </button>
              <span className="pager__label">
                Page {formatInt(currentPage)} of {formatInt(pageCount)}
              </span>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage >= pageCount}
              >
                Next
              </button>
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}
