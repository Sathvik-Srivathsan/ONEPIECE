import type { ArchiveModel } from '../types/episode';
import { formatEpisodeList, formatInt, formatMean } from '../utils/format';
import { SectionHead } from './SectionHead';

interface StatsSectionProps {
  model: ArchiveModel;
}

export function StatsSection({ model }: StatsSectionProps) {
  const { dataset, stats } = model;
  const excluded = dataset.rejected.length;
  const missingChapters = dataset.rejected.filter(
    (row) => row.reason === 'missing-chapters',
  ).length;

  return (
    <section className="section" id="overview">
      <div className="shell">
        <SectionHead
          index="01"
          label="Statistical Overview"
          title="The adaptation at a glance"
          lede="Every figure below is calculated from the mapping file itself — no estimates, no filled-in values. Records that failed validation are counted separately and never silently dropped."
        />

        <div className="stat-grid">
          <article className="stat">
            <p className="stat__label">Episodes with data</p>
            <p className="stat__value">{formatInt(stats.episodeCount)}</p>
            <p className="stat__note">
              of {formatInt(dataset.rawRowCount)} rows read · {formatInt(excluded)} excluded
            </p>
          </article>

          <article className="stat">
            <p className="stat__label">Chapters adapted</p>
            <p className="stat__value">{formatInt(stats.chapterTotal)}</p>
            <p className="stat__note">
              sum of valid chapter counts across {formatInt(stats.denominator)} episodes
            </p>
          </article>

          <article className="stat stat--teal">
            <p className="stat__label">Mean per episode</p>
            <p className="stat__value">{formatMean(stats.mean)}</p>
            <p className="stat__note">
              median {formatInt(stats.median)} · range {formatInt(stats.min)}–
              {formatInt(stats.max)}
            </p>
          </article>

          <article className="stat stat--gold">
            <p className="stat__label">Highest single episode</p>
            <p className="stat__value">{formatInt(stats.max)}</p>
            <p className="stat__note">
              Episode {formatInt(stats.maxEpisode)} · the series maximum
            </p>
          </article>
        </div>

        <details className="integrity">
          <summary className="integrity__summary">
            <span className="integrity__glyph" aria-hidden="true">
              +
            </span>
            <span className="integrity__title">Data integrity report</span>
            <span className="integrity__facts">
              <span>
                <strong>{formatInt(excluded)}</strong>{' '}
                {excluded === 1 ? 'record' : 'records'} excluded
              </span>
              <span>
                <strong>{formatInt(dataset.duplicates.length)}</strong>{' '}
                {dataset.duplicates.length === 1 ? 'duplicate conflict' : 'duplicate conflicts'}
              </span>
              <span>
                <strong>{formatInt(dataset.missingEpisodes.length)}</strong>{' '}
                {dataset.missingEpisodes.length === 1 ? 'episode gap' : 'episode gaps'}
              </span>
              <span>
                <strong>{formatInt(missingChapters)}</strong>{' '}
                {missingChapters === 1 ? 'missing count' : 'missing counts'}
              </span>
            </span>
          </summary>

          <div className="integrity__body">
            <p className="integrity__lead">
              The file was read row by row with Papa Parse. A record is only charted when both
              an episode number and a whole, non-negative chapter count could be read. Everything
              else is listed here and left out of the calculations instead of being guessed at.
            </p>

            {dataset.rejected.length > 0 ? (
              <table className="integrity__table">
                <caption className="sr-only">Rows that failed validation</caption>
                <thead>
                  <tr>
                    <th scope="col">Row</th>
                    <th scope="col">Raw episode</th>
                    <th scope="col">Raw chapters</th>
                    <th scope="col">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {dataset.rejected.map((row) => (
                    <tr key={`${row.row}-${row.reason}`}>
                      <td>{formatInt(row.row)}</td>
                      <td>{row.rawEpisode || '—'}</td>
                      <td>{row.rawChapters || '—'}</td>
                      <td>{row.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="integrity__lead">
                Every row in the file passed validation on this read.
              </p>
            )}

            <ul className="integrity__notes">
              {dataset.duplicates.length > 0 ? (
                <li>
                  {formatInt(dataset.duplicates.length)} duplicate episode number
                  {dataset.duplicates.length === 1 ? '' : 's'} appeared. The first occurrence was
                  kept and each conflicting row is listed above.
                </li>
              ) : (
                <li>No duplicate episode numbers were found in the validated records.</li>
              )}
              {dataset.missingEpisodes.length > 0 ? (
                <li>
                  Episode{dataset.missingEpisodes.length === 1 ? '' : 's'}{' '}
                  {formatEpisodeList(dataset.missingEpisodes)} have no row in the file. Their
                  position is kept on the axis but no bar is drawn — a gap is not a zero.
                </li>
              ) : (
                <li>
                  Every episode from {formatInt(dataset.episodeMin)} to{' '}
                  {formatInt(dataset.episodeMax)} has at least one record.
                </li>
              )}
              <li>
                {formatInt(dataset.prefixedEpisodeCount)} episode tokens used a prefix such as
                “n°” or “N°”. They were normalised to numbers for sorting and selection.
              </li>
              <li>
                Every chapter count in the file is a whole number, so a zero always means “zero
                chapters recorded”, never “missing”.
              </li>
            </ul>
          </div>
        </details>
      </div>
    </section>
  );
}
