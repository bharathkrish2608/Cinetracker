import { useState } from "react";
import { Film, Tv } from "lucide-react";
import { Link } from "react-router-dom";
import type { CatalogueItem, MediaType } from "../../types/catalogue";

export function PosterCard({
  item,
  mediaType,
  status,
}: {
  item: CatalogueItem;
  mediaType: MediaType;
  status?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const title = item.display_title ?? item.title ?? item.name ?? "Untitled";
  const date = item.release_date ?? item.first_air_date;
  const year = date?.slice(0, 4);
  const detailPath =
    mediaType === "movie" ? `/movie/${item.id}` : `/tv/${item.id}`;

  return (
    <article className="poster-card">
      <Link
        className="poster-card__link"
        to={detailPath}
        aria-label={`View ${title}`}
      >
        <div className="poster-card__image">
          {item.poster_url && !imageFailed ? (
            <img
              src={item.poster_url}
              alt={`${title} poster`}
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              className="poster-card__missing"
              aria-label="Poster unavailable"
            >
              {mediaType === "movie" ? (
                <Film size={24} strokeWidth={1.4} />
              ) : (
                <Tv size={24} strokeWidth={1.4} />
              )}
            </div>
          )}
          {status && (
            <span className="poster-card__status">
              {status.split("_").join(" ").toLowerCase()}
            </span>
          )}
          {item.vote_average !== undefined && item.vote_average > 0 && (
            <span className="poster-card__rating">
              {item.vote_average.toFixed(1)}
            </span>
          )}
        </div>
        <h3>{title}</h3>
        <p>
          {year ??
            (mediaType === "movie"
              ? "Release date unavailable"
              : "Air date unavailable")}
        </p>
      </Link>
    </article>
  );
}
