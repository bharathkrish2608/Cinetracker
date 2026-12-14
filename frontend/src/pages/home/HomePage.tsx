import { ArrowDownRight, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Loading } from "../../components/common/Loading";
import { CatalogueShelf } from "../../components/catalogue/CatalogueShelf";
import { useHealthStatus } from "../../hooks/useHealthStatus";
import "./home-page.css";

export function HomePage() {
  const health = useHealthStatus();
  return (
    <>
      <section className="welcome page-width">
        <div className="welcome__copy">
          <p className="eyebrow">
            <span className="eyebrow__rule" /> A home for what you watch
          </p>
          <h1 className="display-type">
            Keep your
            <br />
            <em>film life</em> close.
          </h1>
          <p className="welcome__summary">
            A personal place to gather the films and series that stay with you.
          </p>
          <div className="welcome__actions">
            <Link className="button button--solid" to="/explore">
              Enter CineTrack <ArrowRight size={16} />
            </Link>
            <Link className="text-link" to="/register">
              Create an account <ArrowDownRight size={15} />
            </Link>
          </div>
          <div className="api-status" aria-live="polite">
            <span
              className={`api-status__indicator ${health.isSuccess ? "is-online" : health.isError ? "is-offline" : ""}`}
            />
            {health.isPending && (
              <Loading label="Connecting to CineTrack API" />
            )}
            {health.isSuccess && (
              <span>API connected - {health.data.service}</span>
            )}
            {health.isError && (
              <span>API unavailable - Start the backend to connect</span>
            )}
          </div>
        </div>
        <div
          className="welcome__image"
          role="img"
          aria-label="An empty cinema auditorium before the film begins"
        >
          <div className="image-caption">
            <span>01</span>
            <span>Before the first frame</span>
          </div>
        </div>
        <div className="welcome__index" aria-hidden="true">
          A personal film journal
        </div>
      </section>
      <section className="home-content page-width">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The beginning</p>
            <h2 className="display-type">Make room for good stories.</h2>
          </div>
          <p className="section-heading__note">
            Your catalogue and personal library will take shape here.
          </p>
        </div>
        <div className="foundation-row">
          <span className="foundation-row__number">01</span>
          <div>
            <h3>One place to keep it all</h3>
            <p>Movies and series, gathered into a personal record.</p>
          </div>
          <span className="foundation-row__status">Foundation in progress</span>
        </div>
      </section>
      <section
        className="page-width catalogue-content"
        aria-label="Discover films and television"
      >
        <CatalogueShelf
          title="Trending movies"
          mediaType="movie"
          category="trending"
          seeAll="/explore/movies"
        />
        <CatalogueShelf
          title="Popular movies"
          mediaType="movie"
          category="popular"
          seeAll="/explore/movies"
        />
        <CatalogueShelf
          title="Trending television"
          mediaType="tv"
          category="trending"
          seeAll="/explore/tv"
        />
        <CatalogueShelf
          title="Coming soon"
          mediaType="movie"
          category="upcoming"
          seeAll="/explore/movies"
        />
      </section>
    </>
  );
}
