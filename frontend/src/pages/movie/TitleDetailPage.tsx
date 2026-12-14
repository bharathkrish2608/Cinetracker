import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Loading } from "../../components/common/Loading";
import { LibraryStatusControl } from "../../components/library/LibraryStatusControl";
import { TitleRatingControl } from "../../components/reviews/TitleRatingControl";
import {
  getCredits,
  getMovieDetails,
  getMovieVideos,
  getTVDetails,
} from "../../services/catalogueService";
import type { CatalogueItem, MediaType } from "../../types/catalogue";
import "../../components/catalogue/catalogue.css";

function displayTitle(title: CatalogueItem) {
  return title.display_title ?? title.title ?? title.name ?? "Untitled";
}

function yearOf(value?: string) {
  return value?.slice(0, 4) || "Date unavailable";
}

export function TitleDetailPage({ mediaType }: { mediaType: MediaType }) {
  const { id, movieId } = useParams();
  const tmdbId = Number(id ?? movieId);
  const validId = Number.isSafeInteger(tmdbId) && tmdbId > 0;
  const titleQuery = useQuery({
    queryKey: ["catalogue-detail", mediaType, tmdbId],
    queryFn: () =>
      mediaType === "movie" ? getMovieDetails(tmdbId) : getTVDetails(tmdbId),
    enabled: validId,
  });
  const creditsQuery = useQuery({
    queryKey: ["catalogue-credits", mediaType, tmdbId],
    queryFn: () => getCredits(mediaType, tmdbId),
    enabled: validId,
  });
  const videosQuery = useQuery({
    queryKey: ["catalogue-videos", tmdbId],
    queryFn: () => getMovieVideos(tmdbId),
    enabled: validId && mediaType === "movie",
  });

  if (!validId) {
    return (
      <section className="page-width placeholder-page">
        <p className="eyebrow">CineTrack / Catalogue</p>
        <h1 className="display-type">Title not found.</h1>
      </section>
    );
  }
  if (titleQuery.isPending) {
    return (
      <div className="page-width placeholder-page">
        <Loading label="Loading title details" />
      </div>
    );
  }
  if (titleQuery.isError || !titleQuery.data) {
    return (
      <section className="page-width placeholder-page">
        <p className="eyebrow">CineTrack / Catalogue</p>
        <h1 className="display-type">Details unavailable.</h1>
        <ErrorMessage message={errorMessage(titleQuery.error)} />
      </section>
    );
  }

  const title = titleQuery.data;
  const titleName = displayTitle(title);
  const date =
    mediaType === "movie" ? title.release_date : title.first_air_date;
  const backdrop = title.backdrop_url;
  const trailer =
    videosQuery.data?.results.find(
      (video) =>
        video.site === "YouTube" && video.type === "Trailer" && video.official,
    ) ??
    videosQuery.data?.results.find(
      (video) => video.site === "YouTube" && video.type === "Trailer",
    );
  const director = creditsQuery.data?.crew.find(
    (person) => person.job === "Director",
  );

  return (
    <article className="page-width title-detail">
      <header
        className="title-detail__hero"
        style={backdrop ? { backgroundImage: `url("${backdrop}")` } : undefined}
      >
        <div className="title-detail__hero-inner">
          {title.poster_url ? (
            <img
              className="title-detail__poster"
              src={title.poster_url}
              alt={`${titleName} poster`}
            />
          ) : (
            <div
              className="title-detail__poster title-detail__poster--missing"
              aria-label="Poster unavailable"
            >
              No poster
            </div>
          )}
          <div className="title-detail__copy">
            <p className="eyebrow">
              CineTrack / {mediaType === "movie" ? "Film" : "Television"}
            </p>
            <h1 className="display-type">
              {titleName} <span>({yearOf(date)})</span>
            </h1>
            <div className="title-detail__meta">
              <span>{mediaType === "movie" ? "Movie" : "TV series"}</span>
              {mediaType === "movie" && title.runtime != null && (
                <span>{title.runtime} min</span>
              )}
              <span className="title-detail__rating">
                TMDB {title.vote_average?.toFixed(1) ?? "-"} / 10
              </span>
            </div>
            <LibraryStatusControl
              mediaType={mediaType === "movie" ? "MOVIE" : "TV"}
              tmdbId={tmdbId}
            />
            <TitleRatingControl
              mediaType={mediaType === "movie" ? "MOVIE" : "TV"}
              tmdbId={tmdbId}
            />
            <div className="title-detail__genres">
              {(title.genres ?? []).map((genre) => (
                <span className="title-detail__genre" key={genre.id}>
                  {genre.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="title-detail__body">
        <div>
          <section>
            <h2 className="display-type">Synopsis</h2>
            <p className="title-detail__overview">
              {title.overview || "No synopsis is available for this title."}
            </p>
          </section>
          {mediaType === "movie" && trailer && (
            <section className="title-detail__section">
              <h2 className="display-type">Trailer</h2>
              <iframe
                className="title-detail__trailer"
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}`}
                title={`${titleName} official trailer`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </section>
          )}
        </div>
        <dl className="title-detail__facts">
          {mediaType === "movie" ? (
            <>
              <div>
                <dt>Release date</dt>
                <dd>{title.release_date || "Not listed"}</dd>
              </div>
              <div>
                <dt>Runtime</dt>
                <dd>
                  {title.runtime ? `${title.runtime} minutes` : "Not listed"}
                </dd>
              </div>
              {director && (
                <div>
                  <dt>Director</dt>
                  <dd>{director.name}</dd>
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <dt>First aired</dt>
                <dd>{title.first_air_date || "Not listed"}</dd>
              </div>
              <div>
                <dt>Last aired</dt>
                <dd>{title.last_air_date || "Not listed"}</dd>
              </div>
              <div>
                <dt>Seasons</dt>
                <dd>{title.number_of_seasons ?? "Not listed"}</dd>
              </div>
              <div>
                <dt>Episodes</dt>
                <dd>{title.number_of_episodes ?? "Not listed"}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{title.status || "Not listed"}</dd>
              </div>
            </>
          )}
        </dl>
      </div>

      <section className="title-detail__section">
        <h2 className="display-type">Cast</h2>
        {creditsQuery.isPending && <Loading label="Loading cast and crew" />}
        {creditsQuery.isError && (
          <ErrorMessage message={errorMessage(creditsQuery.error)} />
        )}
        {creditsQuery.data?.cast.length ? (
          <div className="title-detail__cast">
            {creditsQuery.data.cast.slice(0, 12).map((person) => (
              <article
                className="cast-card"
                key={`${person.id}-${person.character}`}
              >
                {person.profile_url ? (
                  <img
                    className="cast-card__image"
                    src={person.profile_url}
                    alt={person.name}
                    loading="lazy"
                  />
                ) : (
                  <div
                    className="cast-card__image"
                    aria-label="Profile unavailable"
                  />
                )}
                <h3>{person.name}</h3>
                <p>{person.character || "Cast"}</p>
              </article>
            ))}
          </div>
        ) : (
          !creditsQuery.isPending && (
            <p className="catalogue-empty">
              Cast information is not available.
            </p>
          )
        )}
      </section>
      <p className="tmdb-credit">
        Metadata and images provided by{" "}
        <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
          TMDB
        </a>
        .
      </p>
    </article>
  );
}
