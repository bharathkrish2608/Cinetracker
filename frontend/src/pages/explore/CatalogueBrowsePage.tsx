import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Loading } from "../../components/common/Loading";
import { PosterCard } from "../../components/catalogue/PosterCard";
import { getCatalogueList } from "../../services/catalogueService";
import type { CatalogueCategory, MediaType } from "../../types/catalogue";
import "../../components/catalogue/catalogue.css";

const options: Record<MediaType, CatalogueCategory[]> = {
  movie: ["trending", "popular", "upcoming", "top-rated"],
  tv: ["trending", "popular", "top-rated"],
};

const labels: Record<CatalogueCategory, string> = {
  trending: "Trending",
  popular: "Popular",
  upcoming: "Upcoming",
  "top-rated": "Top rated",
};

export function CatalogueBrowsePage({ mediaType }: { mediaType: MediaType }) {
  const [category, setCategory] = useState<CatalogueCategory>(
    mediaType === "movie" ? "popular" : "trending",
  );
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["catalogue", mediaType, category, page],
    queryFn: () => getCatalogueList(mediaType, category, page),
  });
  const title = mediaType === "movie" ? "Movies" : "Television";

  return (
    <div className="page-width catalogue-content">
      <section className="catalogue-intro">
        <div>
          <p className="eyebrow">CineTrack / Explore</p>
          <h1 className="display-type">{title} to discover.</h1>
        </div>
        <Link className="text-link" to="/explore">
          Search all titles
        </Link>
      </section>
      <nav className="catalogue-tabs" aria-label={`${title} categories`}>
        {options[mediaType].map((option) => (
          <button
            key={option}
            className={category === option ? "active" : ""}
            type="button"
            onClick={() => {
              setCategory(option);
              setPage(1);
            }}
          >
            {labels[option]}
          </button>
        ))}
      </nav>
      {query.isPending && (
        <Loading
          label={`Loading ${labels[category].toLowerCase()} ${title.toLowerCase()}`}
        />
      )}
      {query.isError && <ErrorMessage message={errorMessage(query.error)} />}
      {query.data && query.data.results.length > 0 && (
        <>
          <p className="catalogue-result-count">
            {query.data.total_results} titles
          </p>
          <div className="catalogue-results">
            {query.data.results.map((item) => (
              <PosterCard key={item.id} item={item} mediaType={mediaType} />
            ))}
          </div>
          <div className="catalogue-pagination">
            <Button
              variant="quiet"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <span>
              Page {query.data.page} of {query.data.total_pages}
            </span>
            <Button
              variant="quiet"
              disabled={page >= query.data.total_pages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </>
      )}
      {query.data?.results.length === 0 && (
        <p className="catalogue-empty">
          No titles are available in this section.
        </p>
      )}
    </div>
  );
}
