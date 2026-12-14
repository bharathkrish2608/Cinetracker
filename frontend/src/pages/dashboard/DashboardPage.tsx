import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Loading } from "../../components/common/Loading";
import { getPersonalDashboard } from "../../services/dashboardService";
import "./dashboard.css";

function formatWatchTime(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0m";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function DashboardPage() {
  const dashboard = useQuery({
    queryKey: ["personal-dashboard"],
    queryFn: getPersonalDashboard,
  });

  if (dashboard.isPending) {
    return (
      <section className="page-width dashboard-page">
        <Loading label="Loading your dashboard" />
      </section>
    );
  }

  if (dashboard.isError || !dashboard.data) {
    return (
      <section className="page-width dashboard-page">
        <p className="eyebrow">CineTrack / Dashboard</p>
        <h1 className="display-type">Personal statistics.</h1>
        <ErrorMessage message={errorMessage(dashboard.error)} />
      </section>
    );
  }

  const stats = dashboard.data;
  const maxMonthly = Math.max(
    1,
    ...stats.monthlyActivity.map((item) => item.count),
  );
  const maxGenre = Math.max(1, ...stats.topGenres.map((item) => item.count));
  const hasAnyActivity =
    stats.totalMoviesWatched > 0 ||
    stats.totalTvShowsWatched > 0 ||
    stats.totalWatchEntries > 0 ||
    stats.currentlyWatchingCount > 0 ||
    stats.wantToWatchCount > 0 ||
    stats.ratedTitlesCount > 0;

  return (
    <section className="page-width dashboard-page">
      <div className="dashboard-page__heading">
        <div>
          <p className="eyebrow">CineTrack / Dashboard</p>
          <h1 className="display-type">Your viewing ledger.</h1>
        </div>
        <div className="dashboard-page__heading-links">
          <Link to="/library">Library</Link>
          <Link to="/diary">Watch diary</Link>
          <Link to="/explore">Explore catalogue</Link>
        </div>
      </div>

      {!hasAnyActivity && (
        <div className="dashboard-empty">
          Your dashboard is ready.{" "}
          <Link to="/explore">Discover films or series</Link>, add titles to
          your library, or log your first watch in the{" "}
          <Link to="/diary">watch diary</Link>.
        </div>
      )}

      <dl className="dashboard-stats">
        <div className="dashboard-stats__item">
          <dt>Movies watched</dt>
          <dd>{stats.totalMoviesWatched}</dd>
        </div>
        <div className="dashboard-stats__item">
          <dt>TV shows watched</dt>
          <dd>{stats.totalTvShowsWatched}</dd>
        </div>
        <div className="dashboard-stats__item">
          <dt>Total watch entries</dt>
          <dd>{stats.totalWatchEntries}</dd>
          <span className="dashboard-stats__note">Includes rewatches</span>
        </div>
        <div className="dashboard-stats__item">
          <dt>Total watch time</dt>
          <dd>{formatWatchTime(stats.totalWatchMinutes)}</dd>
          <span className="dashboard-stats__note">
            {stats.moviesWithRuntimeCount > 0
              ? `From ${stats.moviesWithRuntimeCount} movie${stats.moviesWithRuntimeCount === 1 ? "" : "s"} with runtime`
              : "Recorded movie runtimes"}
          </span>
        </div>
        <div className="dashboard-stats__item">
          <dt>Average rating</dt>
          <dd>
            {stats.averagePersonalRating !== null
              ? `${stats.averagePersonalRating.toFixed(1)} / 10`
              : "—"}
          </dd>
          <span className="dashboard-stats__note">
            {stats.ratedTitlesCount > 0
              ? `Across ${stats.ratedTitlesCount} rated title${stats.ratedTitlesCount === 1 ? "" : "s"}`
              : "No ratings yet"}
          </span>
        </div>
        <div className="dashboard-stats__item">
          <dt>Currently watching</dt>
          <dd>{stats.currentlyWatchingCount}</dd>
        </div>
        <div className="dashboard-stats__item">
          <dt>Want to watch</dt>
          <dd>{stats.wantToWatchCount}</dd>
        </div>
      </dl>

      <div className="dashboard-panels">
        <section className="dashboard-panel" aria-labelledby="monthly-heading">
          <h2 className="display-type dashboard-panel__title" id="monthly-heading">
            Monthly viewing activity
          </h2>
          {stats.monthlyActivity.length === 0 ? (
            <p className="dashboard-empty">
              No diary entries recorded yet. Log a viewing in your{" "}
              <Link to="/diary">Watch Diary</Link> to see monthly activity.
            </p>
          ) : (
            <div className="monthly-chart" role="img" aria-label="Monthly viewing activity bar chart">
              {stats.monthlyActivity.map((point) => (
                <div className="monthly-chart__col" key={point.month}>
                  <span className="monthly-chart__count">{point.count}</span>
                  <div className="monthly-chart__bar-wrap">
                    <div
                      className="monthly-chart__bar"
                      style={{
                        height: `${Math.max(8, Math.round((point.count / maxMonthly) * 100))}%`,
                      }}
                      title={`${point.label}: ${point.count} (${point.movies} movies, ${point.tv} TV)`}
                    />
                  </div>
                  <span className="monthly-chart__label">{point.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-panel" aria-labelledby="genres-heading">
          <h2 className="display-type dashboard-panel__title" id="genres-heading">
            Most-watched genres
          </h2>
          {stats.topGenres.length === 0 ? (
            <p className="dashboard-empty">
              Genre patterns appear once watched titles include genre metadata.
            </p>
          ) : (
            <div className="genre-bars">
              {stats.topGenres.map((genre) => (
                <div className="genre-bars__row" key={genre.name}>
                  <div className="genre-bars__meta">
                    <span>{genre.name}</span>
                    <span>
                      {genre.count} {genre.count === 1 ? "title" : "titles"}
                    </span>
                  </div>
                  <div className="genre-bars__track">
                    <div
                      className="genre-bars__fill"
                      style={{
                        width: `${Math.max(10, Math.round((genre.count / maxGenre) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="dashboard-recent" aria-labelledby="recent-heading">
        <div className="dashboard-recent__header">
          <h2 className="display-type dashboard-panel__title" id="recent-heading">
            Recently watched
          </h2>
          <Link className="text-link" to="/diary">
            Full diary
          </Link>
        </div>
        {stats.recentlyWatched.length === 0 ? (
          <p className="dashboard-empty">
            No recently watched titles yet.{" "}
            <Link to="/diary">Record a viewing</Link> to begin your watch log.
          </p>
        ) : (
          <div className="dashboard-recent__list">
            {stats.recentlyWatched.map((entry) => {
              const target =
                entry.media_type === "MOVIE"
                  ? `/movie/${entry.tmdb_id}`
                  : `/tv/${entry.tmdb_id}`;
              return (
                <Link
                  className="dashboard-recent__card"
                  to={target}
                  key={entry.id}
                >
                  {entry.poster_url ? (
                    <img
                      className="dashboard-recent__poster"
                      src={entry.poster_url}
                      alt={`${entry.title} poster`}
                      loading="lazy"
                    />
                  ) : (
                    <div className="dashboard-recent__poster dashboard-recent__poster--missing">
                      No poster
                    </div>
                  )}
                  <p className="dashboard-recent__title">{entry.title}</p>
                  <p className="dashboard-recent__date">
                    {entry.watched_date} ·{" "}
                    {entry.media_type === "MOVIE" ? "Movie" : "TV"}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}
