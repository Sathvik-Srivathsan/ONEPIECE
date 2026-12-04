import { Link } from 'react-router-dom';
import { PageFrame } from '../components/PageFrame';

export function ResearchPage() {
  return (
    <PageFrame>
      <section className="page-head">
        <div className="shell">
          <p className="eyebrow">
            <span className="eyebrow__index">Research</span>
            <span>Long-form investigations</span>
          </p>
          <h1 className="page-head__title">Research</h1>
          <p className="page-head__lede">
            The explorations on this site are built to answer specific questions with data. Research
            is the written side of the archive: longer investigations into what those numbers mean
            for the series.
          </p>
          <p className="page-status">
            Nothing is published on this page yet. The investigations below are planned and clearly
            marked as such.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <ol className="research-list research-list--page">
            <li className="research-item">
              <span className="research-item__index">01</span>
              <div>
                <h2 className="research-item__title">What an adaptation rate actually tells you</h2>
                <p className="research-item__body">
                  An episode adapting one chapter and an episode adapting four are doing different
                  things. This investigation will set out how to read a chapter-equivalent score
                  without treating it as a rating.
                </p>
              </div>
              <span className="research-item__status">Planned</span>
            </li>
            <li className="research-item">
              <span className="research-item__index">02</span>
              <div>
                <h2 className="research-item__title">Filler, recaps and the shape of a long series</h2>
                <p className="research-item__body">
                  Some episodes adapt no chapters at all. The essay will examine what a zero means in
                  this dataset, and what it does not mean.
                </p>
              </div>
              <span className="research-item__status">Planned</span>
            </li>
            <li className="research-item">
              <span className="research-item__index">03</span>
              <div>
                <h2 className="research-item__title">One chapter, one episode</h2>
                <p className="research-item__body">
                  The most common outcome in the dataset is a single chapter per episode. Why does
                  that rhythm dominate, and where does it break down?
                </p>
              </div>
              <span className="research-item__status">Planned</span>
            </li>
          </ol>

          <div className="page-next">
            <p className="page-next__label">Meanwhile</p>
            <Link className="feature__link" to="/explore/adaptation">
              Read the live episode-to-manga analysis <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
