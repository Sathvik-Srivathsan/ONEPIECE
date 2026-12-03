import { Link } from 'react-router-dom';
import { PageFrame } from '../components/PageFrame';

export function NotFoundPage() {
  return (
    <PageFrame>
      <section className="page-head page-head--full">
        <div className="shell">
          <p className="eyebrow">
            <span className="eyebrow__index">404</span>
            <span>Off the chart</span>
          </p>
          <h1 className="page-head__title">This page is not on the map</h1>
          <p className="page-head__lede">
            The address you followed does not exist in the archive. The exploration and the rest of
            the publication are still where they should be.
          </p>
          <div className="home-hero__actions">
            <Link className="btn btn--primary" to="/">
              Return to the homepage
            </Link>
            <Link className="btn" to="/explore/adaptation">
              Open the adaptation chart
            </Link>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
