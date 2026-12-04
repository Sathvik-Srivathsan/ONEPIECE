import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CompassArt } from '../components/CompassArt';
import { FeatureChart } from '../components/FeatureChart';
import { PageFrame } from '../components/PageFrame';
import { useEpisodeData } from '../hooks/useEpisodeData';
import { formatEquivalent, formatInt, formatMean } from '../utils/format';

export function HomePage() {
  const { state } = useEpisodeData();
  const model = state.status === 'ready' ? state.model : null;

  const preview = useMemo(() => {
    if (!model) return null;

    const byEpisode = new Map<number, number>();
    for (const record of model.dataset.records) {
      byEpisode.set(record.episode, record.equivalents);
    }

    const categories = model.dataset.categories;
    return {
      categories,
      values: categories.map((episode) => byEpisode.get(episode) ?? null),
    };
  }, [model]);

  return (
    <PageFrame>
      <section className="home-hero">
        <div className="home-hero__wash" aria-hidden="true" />
        <div className="shell home-hero__inner">
          <div className="home-hero__copy">
            <p className="hero__kicker">
              <span className="hero__kicker-rule" aria-hidden="true" />
              Independent research · One Piece
            </p>
            <h1 className="home-hero__title">
              The Grand Line <span className="hero__title-accent">Archive</span>
            </h1>
            <p className="home-hero__tagline">A journey worth measuring.</p>
            <p className="home-hero__lede">
              A research publication about One Piece. It begins with one question — how much manga
              does each anime episode actually adapt? — and treats the carefully weighted answer
              as data worth exploring.
            </p>
            <div className="home-hero__actions">
              <Link className="btn btn--primary" to="/explore/adaptation">
                Explore the adaptation chart
              </Link>
              <Link className="btn" to="/research">
                Read the research
              </Link>
            </div>
          </div>

          <aside className="home-hero__aside">
            <CompassArt />
            <dl className="hero__ledger">
              <div>
                <dt>Project</dt>
                <dd>An ongoing archive</dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>api.api-onepiece.com</dd>
              </div>
              <div>
                <dt>Published</dt>
                <dd>2026</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>First exploration live</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <section className="home-section" aria-labelledby="featured-title">
        <div className="shell">
          <p className="eyebrow">
            <span className="eyebrow__index">01</span>
            <span>Featured research</span>
          </p>

          <div className="feature">
            <div className="feature__copy">
              <h2 className="feature__title" id="featured-title">
                Episode-to-manga adaptation
              </h2>
              <p className="feature__lede">
                Every anime episode, scored in chapter-equivalents: each manga chapter is split
                across the episodes that adapt it, so no chapter is counted twice. The interactive
                analysis reads the whole series at once, focuses on a range, shows the distribution
                of scores, and lets you search the underlying records.
              </p>

              {model ? (
                <dl className="feature__facts">
                  <div>
                    <dt>Episodes mapped</dt>
                    <dd>{formatInt(model.stats.episodeCount)}</dd>
                  </div>
                  <div>
                    <dt>Chapters mapped</dt>
                    <dd>{formatInt(model.stats.distinctChapters)}</dd>
                  </div>
                  <div>
                    <dt>Mean per episode</dt>
                    <dd>{formatMean(model.stats.mean)}</dd>
                  </div>
                  <div>
                    <dt>Highest score</dt>
                    <dd>{formatEquivalent(model.stats.max)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="feature__loading">
                  {state.status === 'error'
                    ? 'The dataset could not be read, so no figures are shown.'
                    : 'Reading the dataset…'}
                </p>
              )}

              <Link className="feature__link" to="/explore/adaptation">
                Open the interactive analysis
                <span aria-hidden="true"> →</span>
              </Link>
            </div>

            <div className="feature__visual">
              {preview && model ? (
                <FeatureChart
                  categories={preview.categories}
                  values={preview.values}
                  globalMax={model.stats.max}
                />
              ) : (
                <div className="feature__placeholder" aria-hidden="true" />
              )}
              <p className="feature__caption">
                Chapter-equivalents per episode, drawn from the full validated dataset. Each bar is
                one episode; the interactive page carries the labels, tooltips and range analysis.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section" id="explore" aria-labelledby="explore-title">
        <div className="shell">
          <p className="eyebrow">
            <span className="eyebrow__index">02</span>
            <span>Explore</span>
          </p>
          <div className="home-section__head">
            <h2 className="home-section__title" id="explore-title">
              The archive, as it stands
            </h2>
            <p className="home-section__lede">
              One exploration is live and interactive. The others are planned, and will appear here
              only once they are built on real data.
            </p>
          </div>

          <div className="card-grid">
            <Link className="card card--live" to="/explore/adaptation">
              <span className="card__status">Live</span>
              <h3 className="card__title">Episode-to-manga adaptation</h3>
              <p className="card__body">
                Every episode with its chapter-equivalents and the exact manga chapter numbers
                behind them: full-series zoom, focus mode, a distribution histogram and a
                searchable data table.
              </p>
              <span className="card__link">
                Open the analysis <span aria-hidden="true">→</span>
              </span>
            </Link>

            <article className="card card--planned">
              <span className="card__status card__status--planned">Planned</span>
              <h3 className="card__title">Arc-by-arc coverage</h3>
              <p className="card__body">
                How adaptation behaves inside each story arc, once arc boundaries are mapped to
                episodes.
              </p>
            </article>

            <article className="card card--planned">
              <span className="card__status card__status--planned">Planned</span>
              <h3 className="card__title">Pacing across the Grand Line</h3>
              <p className="card__body">
                Chapter-per-episode pacing compared across the eras of the series.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-section" id="research" aria-labelledby="home-research-title">
        <div className="shell">
          <p className="eyebrow">
            <span className="eyebrow__index">03</span>
            <span>Research</span>
          </p>
          <div className="home-section__head">
            <h2 className="home-section__title" id="home-research-title">
              Long-form investigations
            </h2>
            <p className="home-section__lede">
              The chart answers a question. Research asks why it matters. These investigations are
              planned and not yet published.
            </p>
          </div>

          <ol className="research-list">
            <li className="research-item">
              <span className="research-item__index">01</span>
              <div>
                <h3 className="research-item__title">What an adaptation rate actually tells you</h3>
                <p className="research-item__body">
                  A chapter-equivalent score is a pacing signal, not a quality score. The essay will
                  set out how to read the number carefully.
                </p>
              </div>
              <span className="research-item__status">Planned</span>
            </li>
            <li className="research-item">
              <span className="research-item__index">02</span>
              <div>
                <h3 className="research-item__title">Filler, recaps and the shape of a long series</h3>
                <p className="research-item__body">
                  Why some stretches sit at zero chapters, and what that does to the archive's
                  figures.
                </p>
              </div>
              <span className="research-item__status">Planned</span>
            </li>
            <li className="research-item">
              <span className="research-item__index">03</span>
              <div>
                <h3 className="research-item__title">One chapter, one episode</h3>
                <p className="research-item__body">
                  The most common outcome in the dataset, and what it reveals about the series'
                  rhythm.
                </p>
              </div>
              <span className="research-item__status">Planned</span>
            </li>
          </ol>

          <Link className="feature__link" to="/research">
            Visit the research page <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-about-title">
        <div className="shell">
          <p className="eyebrow">
            <span className="eyebrow__index">04</span>
            <span>About</span>
          </p>
          <div className="about-strip">
            <h2 className="home-section__title" id="home-about-title">
              A small, careful archive
            </h2>
            <p className="home-section__lede">
              The Grand Line Archive is an independent project. Every figure comes from a public
              episode-to-chapter mapping, read directly in the browser with the weighting computed
              here; nothing is estimated, and no missing value is quietly filled in. Data problems
              are reported rather than hidden.
            </p>
            <Link className="feature__link" to="/about">
              More about the project <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
