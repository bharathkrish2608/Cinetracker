import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PosterCard } from "../../components/catalogue/PosterCard";
import { Loading } from "../../components/common/Loading";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import {
  getLibrary,
  removeFromLibrary,
  updateLibraryEntry,
} from "../../services/libraryService";
import type { LibraryMediaType, MediaWatchStatus } from "../../types/api";
import type { CatalogueItem } from "../../types/catalogue";
import "../../components/library/library.css";

const statusOptions: Array<{ value: "" | MediaWatchStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "WANT_TO_WATCH", label: "Want to watch" },
  { value: "WATCHING", label: "Watching" },
  { value: "WATCHED", label: "Watched" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "DROPPED", label: "Dropped" },
];

export function LibraryPage() {
  const queryClient = useQueryClient();
  const [mediaType, setMediaType] = useState<"" | LibraryMediaType>("");
  const [status, setStatus] = useState<"" | MediaWatchStatus>("");
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [sort, setSort] = useState<
    "date_added" | "title" | "title_desc" | "release_date" | "release_date_desc"
  >("date_added");

  const library = useQuery({
    queryKey: ["library-list", mediaType, status, submittedSearch, sort],
    queryFn: () =>
      getLibrary({
        media_type: mediaType || undefined,
        status: status || undefined,
        search: submittedSearch || undefined,
        sort,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      nextStatus,
    }: {
      id: number;
      nextStatus: MediaWatchStatus;
    }) => updateLibraryEntry(id, nextStatus),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["library-list"] }),
  });
  const removeMutation = useMutation({
    mutationFn: (id: number) => removeFromLibrary(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["library-list"] }),
  });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedSearch(search);
  }

  return (
    <section className="page-width library-page">
      <div className="library-page__heading">
        <div>
          <p className="eyebrow">CineTrack / Library</p>
          <h1 className="display-type">Your film life, collected.</h1>
        </div>
        <p>{library.data?.count ?? 0} titles</p>
      </div>

      <form className="library-toolbar" onSubmit={handleSearch}>
        <Input
          id="library-search"
          name="search"
          label="Search library"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="library-filter">
          <span>Media</span>
          <select
            value={mediaType}
            onChange={(event) =>
              setMediaType(event.target.value as "" | LibraryMediaType)
            }
          >
            <option value="">All media</option>
            <option value="MOVIE">Movies</option>
            <option value="TV">TV shows</option>
          </select>
        </label>
        <label className="library-filter">
          <span>Status</span>
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as "" | MediaWatchStatus)
            }
          >
            {statusOptions.map((option) => (
              <option value={option.value} key={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="library-filter">
          <span>Sort</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as typeof sort)}
          >
            <option value="date_added">Recently added</option>
            <option value="title">Title A-Z</option>
            <option value="title_desc">Title Z-A</option>
            <option value="release_date">Earliest release</option>
            <option value="release_date_desc">Latest release</option>
          </select>
        </label>
        <Button type="submit" variant="quiet">
          Search
        </Button>
      </form>

      {library.isPending && <Loading label="Loading library" />}
      {library.isError && (
        <ErrorMessage message={errorMessage(library.error)} />
      )}
      {updateMutation.isError && (
        <ErrorMessage message={errorMessage(updateMutation.error)} />
      )}
      {removeMutation.isError && (
        <ErrorMessage message={errorMessage(removeMutation.error)} />
      )}

      {library.data?.results.length === 0 && (
        <div className="library-empty">
          <h2 className="display-type">Nothing collected yet.</h2>
          <p>Explore a title and add it to begin your library.</p>
        </div>
      )}

      {library.data && library.data.results.length > 0 && (
        <div className="library-grid">
          {library.data.results.map((entry) => {
            const item: CatalogueItem = {
              id: entry.tmdb_id,
              title: entry.media_type === "MOVIE" ? entry.title : undefined,
              name: entry.media_type === "TV" ? entry.title : undefined,
              display_title: entry.title,
              poster_url: entry.poster_url,
              release_date: entry.release_date ?? undefined,
              first_air_date: entry.release_date ?? undefined,
            };
            return (
              <article className="library-card" key={entry.id}>
                <PosterCard
                  item={item}
                  mediaType={entry.media_type === "MOVIE" ? "movie" : "tv"}
                  status={entry.status}
                />
                <label
                  htmlFor={`library-status-${entry.id}`}
                  className="visually-hidden"
                >
                  Status for {entry.title}
                </label>
                <select
                  id={`library-status-${entry.id}`}
                  className="library-card__status"
                  value={entry.status}
                  onChange={(event) =>
                    updateMutation.mutate({
                      id: entry.id,
                      nextStatus: event.target.value as MediaWatchStatus,
                    })
                  }
                >
                  {statusOptions
                    .filter((option) => option.value)
                    .map((option) => (
                      <option value={option.value} key={option.value}>
                        {option.label}
                      </option>
                    ))}
                </select>
                <button
                  className="library-card__remove"
                  type="button"
                  onClick={() => removeMutation.mutate(entry.id)}
                >
                  Remove
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
