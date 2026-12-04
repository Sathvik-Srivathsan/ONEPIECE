import type { ArchiveModel } from '../types/episode';
import { formatEpisodeList, formatEquivalent, formatInt, formatMean } from '../utils/format';
import { SectionHead } from './SectionHead';

interface StatsSectionProps {
  model: ArchiveModel;
}

export function StatsSection({ model }: StatsSectionProps) {
  const { dataset, stats } = model;
  const excluded = dataset.rejected.length;
  const invalidTokens = dataset.invalidChapterTokens;
  const duplicateRows = dataset.rejected.filter(
    (row) => row.reason === 'duplicate-episode',
  ).length;

  return (
    <section className="section" id="overview">
      <div className="shell">
        <SectionHead
          index="01"
          label="Statistical Overview"
          title="The adaptation at a glance"
          lede="Heights are chapter-equivalents. A manga chapter counts as one unit and that unit is divided across every episode that adapts it, so chapters are never double-counted. Every figure is calculated from the mapping itself; records that failed validation are listed separately and never silently dropped."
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
            <p className="stat__label">Manga chapters mapped</p>
            <p className="stat__value">{formatInt(stats.distinctChapters)}</p>
            <p className="stat__note">
              each counted once, across {formatInt(stats.denominator)} episodes
            </p>
          </article>

          <article className="stat stat--teal">
            <p className="stat__label">Mean chapter-equivalents</p>
            <p className="stat__value">{formatMean(stats.mean)}</p>
            <p className="stat__note">
              median {formatEquivalent(stats.median)} · range {formatEquivalent(stats.min)}–
              {formatEquivalent(stats.max)}
            </p>
          </article>

          <article className="stat stat--gold">
            <p className="stat__label">Peak chapter-equivalents</p>
            <p className="stat__value">{formatEquivalent(stats.max)}</p>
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
                <strong>{formatInt(dataset.missingEpisodes.length)}</strong>{' '}
                {dataset.missingEpisodes.length === 1 ? 'episode gap' : 'episode gaps'}
              </span>
              <span>
                <strong>{formatInt(invalidTokens.length)}</strong>{' '}
                {invalidTokens.length === 1 ? 'invalid chapter token' : 'invalid chapter tokens'}
              </span>
              <span>
                <strong>{formatInt(dataset.dedupedChapterTokens)}</strong>{' '}
                {dataset.dedupedChapterTokens === 1 ? 'repeat token removed' : 'repeat tokens removed'}
              </span>
            </span>
          </summary>

          <div className="integrity__body">
            <p className="integrity__lead">
              Each source row was read into actual chapter numbers: prefix labels are stripped,
              repeated and out-of-range tokens are reported here, and every chapter is then split
              evenly across the episodes that adapt it. Nothing is estimated, and a chapter that
              cannot be read is reported instead of guessed.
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
                      <td>{row.rawChapter || '—'}</td>
                      <td>{row.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="integrity__lead">
                Every source row passed validation on this read.
              </p>
            )}

            <ul className="integrity__notes">
              {invalidTokens.length > 0 ? (
                <li>
                  {formatInt(invalidTokens.length)} chapter token
                  {invalidTokens.length === 1 ? '' : 's'} could not be a real chapter and{' '}
                  {invalidTokens.length === 1 ? 'was' : 'were'} skipped:{' '}
                  {invalidTokens
                    .map(
                      (token) =>
                        `“${token.token}” (episode ${formatInt(token.episode)}, “${token.rawChapter}”)`,
                    )
                    .join('; ')}
                  .
                </li>
              ) : null}
              {duplicateRows > 0 ? (
                <li>
                  {formatInt(duplicateRows)} duplicate episode number
                  {duplicateRows === 1 ? '' : 's'} appeared. The first occurrence was kept and
                  each conflicting row is listed above.
                </li>
              ) : (
                <li>No duplicate episode numbers were found in the validated records.</li>
              )}
              {dataset.missingEpisodes.length > 0 ? (
                <li>
                  Episode{dataset.missingEpisodes.length === 1 ? '' : 's'}{' '}
                  {formatEpisodeList(dataset.missingEpisodes)} have no row in the source. Their
                  position is kept on the axis but no bar is drawn — a gap is not a zero.
                </li>
              ) : (
                <li>
                  Every episode from {formatInt(dataset.episodeMin)} to{' '}
                  {formatInt(dataset.episodeMax)} has at least one record.
                </li>
              )}
              <li>
                Chapters {formatInt(dataset.chapterMin)}–{formatInt(dataset.chapterMax)} are
                mapped, and every chapter's equivalents add up to exactly one across the episodes
                that adapt it.
              </li>
              <li>
                {formatInt(stats.zeroChapterCount)} episodes adapt no manga chapters. Zero is a
                recorded value in the source, never a missing one.
              </li>
            </ul>
          </div>
        </details>
      </div>
    </section>
  );
}
