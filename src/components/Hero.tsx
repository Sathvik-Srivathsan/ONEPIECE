import { CompassArt } from './CompassArt';
import { formatIndex, formatInt } from '../utils/format';
import type { Dataset, Statistics } from '../types/episode';

interface HeroProps {
  dataset: Dataset;
  stats: Statistics;
}

export function Hero({ dataset, stats }: HeroProps) {
  const excluded = dataset.rejected.length;

  return (
    <section className="hero" id="top">
      <div className="hero__wash" aria-hidden="true" />
      <div className="shell hero__inner">
        <div className="hero__copy">
          <p className="hero__kicker">
            <span className="hero__kicker-rule" aria-hidden="true" />
            One Piece · Episode-to-Manga Adaptation
          </p>
          <h1 className="hero__title">
            The Grand Line <span className="hero__title-accent">Archive</span>
          </h1>
          <p className="hero__subtitle">
            An exploration of how the One Piece anime translates manga chapters across its
            episode history.
          </p>
          <div className="hero__facts">
            <span>
              <strong>{formatInt(dataset.rawRowCount)}</strong> records read
            </span>
            <span>
              <strong>{formatInt(stats.episodeCount)}</strong> validated
            </span>
            <span>
              <strong>{formatInt(excluded)}</strong> excluded
            </span>
            <span>
              <strong>{formatInt(stats.distinctChapters)}</strong> chapters mapped
            </span>
          </div>
        </div>
        <aside className="hero__aside">
          <CompassArt />
          <dl className="hero__ledger">
            <div>
              <dt>Source</dt>
              <dd>{dataset.sourceLabel}</dd>
            </div>
            <div>
              <dt>Coverage</dt>
              <dd>
                Episodes {formatInt(dataset.episodeMin)}–
                {formatInt(dataset.episodeMax)}
              </dd>
            </div>
            <div>
              <dt>Fields</dt>
              <dd>Episode Number · Chapter Numbers · Chapter-equivalents</dd>
            </div>
            <div>
              <dt>Edition</dt>
              <dd>Archive {formatIndex(1)} · 2026</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
