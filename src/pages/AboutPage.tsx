import { PageFrame } from '../components/PageFrame';

const REPOSITORY = 'https://github.com/Sathvik-Srivathsan/ONEPIECE';

export function AboutPage() {
  return (
    <PageFrame>
      <section className="page-head">
        <div className="shell">
          <p className="eyebrow">
            <span className="eyebrow__index">About</span>
            <span>The project</span>
          </p>
          <h1 className="page-head__title">About the archive</h1>
          <p className="page-head__lede">
            The Grand Line Archive is an independent, data-driven publication about One Piece. It
            starts from one measurable question — how many manga chapters each anime episode adapts —
            and builds an editorial reading of the answer.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="prose">
            <h2>The idea</h2>
            <p>
              Adaptation is where the two versions of One Piece meet. Counting chapters per episode
              turns that meeting point into something you can look at: a full series of roughly a
              thousand episodes, each one a single number.
            </p>
            <p>
              The site treats that as a research object rather than a ranking. It is built to be read
              carefully, not to declare which episodes are good.
            </p>

            <h2>Method</h2>
            <ul>
              <li>
                The dataset is a single mapping file of episode numbers to manga chapter counts,
                read in the browser with Papa Parse.
              </li>
              <li>
                Every row is validated before it is charted. Records with unreadable numbers are
                listed in the data integrity report and excluded from the figures.
              </li>
              <li>
                Missing data is never replaced. A zero is a recorded zero; an episode with no row is
                shown as a gap, not as a zero bar.
              </li>
              <li>
                Statistics are calculated live from the validated records, so the denominators are
                always visible.
              </li>
            </ul>

            <h2>Scope</h2>
            <p>
              One exploration is published. Further explorations and long-form research are planned
              and will be marked as planned until they are built on real data.
            </p>

            <h2>Independence</h2>
            <p>
              This is an independent, non-commercial project. One Piece is the work of Eiichiro Oda
              and Toei Animation; this site has no affiliation with either.
            </p>
          </div>

          <div className="page-next">
            <p className="page-next__label">Source code</p>
            <a className="feature__link" href={REPOSITORY} target="_blank" rel="noreferrer">
              Sathvik-Srivathsan/ONEPIECE on GitHub <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
