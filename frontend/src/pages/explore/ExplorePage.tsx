import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Loading } from "../../components/common/Loading";
import { CatalogueShelf } from "../../components/catalogue/CatalogueShelf";
import { PosterCard } from "../../components/catalogue/PosterCard";
import { searchCatalogue } from "../../services/catalogueService";
import "../../components/catalogue/catalogue.css";

export function ExplorePage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const results = useQuery({
    queryKey: ["catalogue-search", debouncedQuery, page],
    queryFn: () => searchCatalogue(debouncedQuery, page),
    enabled: debouncedQuery.length >= 2,
    staleTime: 30_000,
  });

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDebouncedQuery(query.trim());
    setPage(1);
  }

  return (
    <div className="page-width catalogue-content">
      <section className="catalogue-intro">
        <div>
          <p className="eyebrow">CineTrack / Explore</p>
          <h1 className="display-type">Find your next story.</h1>
        </div>
        <p className="catalogue-intro__copy">
          Search across films and series, or browse a few considered starting
          points.
        </p>
      </section>
      <nav className="catalogue-tabs" aria-label="Browse catalogue">
        <Link className="active" to="/explore">
          Search
        </Link>
        <Link to="/explore/movies">Movies</Link>
        <Link to="/explore/tv">Television</Link>
      </nav>
      <form className="catalogue-search" onSubmit={submitSearch}>
        <Input
          id="catalogue-search"
          name="query"
          label="Search titles"
          placeholder="A title, original title, or series name"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button
          type="submit"
          variant="quiet"
          disabled={query.trim().length < 2}
        >
          Search
        </Button>
      </form>
      {debouncedQuery.length >= 2 ? (
        <section aria-label="Search results">
          {results.isPending && <Loading label="Searching titles" />}
          {results.isError && (
            <ErrorMessage message={errorMessage(results.error)} />
          )}
          {results.data && results.data.results.length > 0 && (
            <>
              <p className="catalogue-result-count">
                {results.data.total_results} matching titles
              </p>
              <div className="catalogue-results">
                {results.data.results.map((item) => (
                  <PosterCard
                    key={`${item.media_type}-${item.id}`}
                    item={item}
                    mediaType={item.media_type ?? "movie"}
                  />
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
                  Page {results.data.page} of {results.data.total_pages}
                </span>
                <Button
                  variant="quiet"
                  disabled={page >= results.data.total_pages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </>
          )}
          {results.data?.results.length === 0 && (
            <p className="catalogue-empty">No titles match that search.</p>
          )}
        </section>
      ) : (
        <>
          <CatalogueShelf
            title="Trending movies"
            mediaType="movie"
            category="trending"
            seeAll="/explore/movies"
          />
          <CatalogueShelf
            title="Trending television"
            mediaType="tv"
            category="trending"
            seeAll="/explore/tv"
          />
        </>
      )}
    </div>
  );
}
