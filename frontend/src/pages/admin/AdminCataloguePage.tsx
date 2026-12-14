import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import { Loading } from "../../components/common/Loading";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import {
  getAdminCatalogue,
  getAdminCatalogueDetail,
  updateAdminCatalogueItem,
} from "../../services/authService";
import type { AdminCatalogueDetail } from "../../types/auth";
import "./admin-pages.css";

interface SelectedRecord {
  mediaType: "movie" | "tv";
  id: number;
}

export function AdminCataloguePage() {
  const queryClient = useQueryClient();
  const [mediaFilter, setMediaFilter] = useState<"all" | "movie" | "tv">("all");
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [selected, setSelected] = useState<SelectedRecord | null>(null);
  const [notice, setNotice] = useState("");

  const [titleValue, setTitleValue] = useState("");
  const [originalTitleValue, setOriginalTitleValue] = useState("");
  const [overviewValue, setOverviewValue] = useState("");
  const [releaseDateValue, setReleaseDateValue] = useState("");
  const [lastAirDateValue, setLastAirDateValue] = useState("");
  const [runtimeValue, setRuntimeValue] = useState("");
  const [seasonsValue, setSeasonsValue] = useState("");
  const [episodesValue, setEpisodesValue] = useState("");
  const [statusValue, setStatusValue] = useState("");
  const [languageValue, setLanguageValue] = useState("");

  const catalogue = useQuery({
    queryKey: ["admin-catalogue", mediaFilter, submittedSearch],
    queryFn: () => getAdminCatalogue(mediaFilter, submittedSearch),
  });

  const detail = useQuery({
    queryKey: ["admin-catalogue-detail", selected?.mediaType, selected?.id],
    queryFn: () =>
      getAdminCatalogueDetail(
        selected!.mediaType,
        selected!.id,
      ),
    enabled: selected !== null,
  });

  useEffect(() => {
    const item: AdminCatalogueDetail | undefined = detail.data?.item;
    if (!item) return;
    if (item.media_type === "MOVIE") {
      setTitleValue(item.title ?? "");
      setOriginalTitleValue(item.original_title ?? "");
      setOverviewValue(item.overview ?? "");
      setReleaseDateValue(item.release_date ?? "");
      setRuntimeValue(item.runtime !== null && item.runtime !== undefined ? String(item.runtime) : "");
      setLanguageValue(item.original_language ?? "");
    } else {
      setTitleValue(item.name ?? item.title ?? "");
      setOriginalTitleValue(item.original_name ?? "");
      setOverviewValue(item.overview ?? "");
      setReleaseDateValue(item.first_air_date ?? "");
      setLastAirDateValue(item.last_air_date ?? "");
      setSeasonsValue(
        item.number_of_seasons !== null && item.number_of_seasons !== undefined
          ? String(item.number_of_seasons)
          : "",
      );
      setEpisodesValue(
        item.number_of_episodes !== null && item.number_of_episodes !== undefined
          ? String(item.number_of_episodes)
          : "",
      );
      setStatusValue(item.status ?? "");
      setLanguageValue(item.original_language ?? "");
    }
  }, [detail.data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error("No catalogue item selected.");
      if (selected.mediaType === "movie") {
        return updateAdminCatalogueItem("movie", selected.id, {
          title: titleValue,
          original_title: originalTitleValue,
          overview: overviewValue,
          release_date: releaseDateValue || null,
          runtime: runtimeValue === "" ? null : Number(runtimeValue),
          original_language: languageValue,
        });
      }
      return updateAdminCatalogueItem("tv", selected.id, {
        name: titleValue,
        original_name: originalTitleValue,
        overview: overviewValue,
        first_air_date: releaseDateValue || null,
        last_air_date: lastAirDateValue || null,
        number_of_seasons: seasonsValue === "" ? null : Number(seasonsValue),
        number_of_episodes: episodesValue === "" ? null : Number(episodesValue),
        status: statusValue,
        original_language: languageValue,
      });
    },
    onSuccess: (result) => {
      setNotice(`Saved metadata for ${result.item.title}.`);
      queryClient.invalidateQueries({ queryKey: ["admin-catalogue"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-catalogue-detail", selected?.mediaType, selected?.id],
      });
    },
    onError: () => setNotice(""),
  });

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedSearch(search);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    saveMutation.mutate();
  }

  return (
    <section className="admin-page">
      <div className="admin-page__heading">
        <div>
          <p className="eyebrow">CineTrack / Administration</p>
          <h1 className="display-type">Local catalogue.</h1>
        </div>
      </div>

      <form className="admin-search admin-search--catalogue" onSubmit={handleSearch}>
        <Input
          id="admin-catalogue-search"
          name="search"
          label="Search title or TMDB ID"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="admin-filter">
          <span>Media</span>
          <select
            value={mediaFilter}
            onChange={(event) =>
              setMediaFilter(event.target.value as "all" | "movie" | "tv")
            }
          >
            <option value="all">All</option>
            <option value="movie">Movies</option>
            <option value="tv">TV shows</option>
          </select>
        </label>
        <Button type="submit" variant="quiet">
          Search
        </Button>
      </form>

      {catalogue.isPending && <Loading label="Loading cached catalogue" />}
      {catalogue.isError && (
        <ErrorMessage message={errorMessage(catalogue.error)} />
      )}
      {notice && (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      )}

      {catalogue.data && (
        <>
          <p className="admin-result-count">
            {catalogue.data.count} cached records
          </p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Media</th>
                  <th>TMDB ID</th>
                  <th>Release / Air date</th>
                  <th>Updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {catalogue.data.results.map((item) => (
                  <tr key={`${item.media_type}-${item.id}`}>
                    <td>
                      <strong>{item.title}</strong>
                    </td>
                    <td>{item.media_type === "MOVIE" ? "Movie" : "TV"}</td>
                    <td>{item.tmdb_id}</td>
                    <td>{item.release_date ?? "—"}</td>
                    <td>
                      {new Date(item.metadata_updated_at).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-inline-btn"
                        onClick={() => {
                          setNotice("");
                          setSelected({
                            mediaType: item.media_type === "MOVIE" ? "movie" : "tv",
                            id: item.id,
                          });
                        }}
                      >
                        Inspect / Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {catalogue.data.results.length === 0 && (
              <p className="admin-empty">
                No locally cached catalogue titles match your filter.
              </p>
            )}
          </div>
        </>
      )}

      {selected && (
        <aside className="admin-inspector" aria-label="Catalogue metadata editor">
          <div className="admin-inspector__header">
            <div>
              <p className="eyebrow">
                {selected.mediaType === "movie" ? "Movie record" : "TV record"} ·
                TMDB #{detail.data?.item.tmdb_id ?? "…"}
              </p>
              <h2 className="display-type">
                {detail.data?.item.title ?? "Loading..."}
              </h2>
            </div>
            <button
              type="button"
              className="admin-inline-btn"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          {detail.isPending && <Loading label="Loading metadata" />}
          {detail.isError && <ErrorMessage message={errorMessage(detail.error)} />}
          {saveMutation.isError && (
            <ErrorMessage message={errorMessage(saveMutation.error)} />
          )}

          {detail.data && (
            <form className="admin-edit-form" onSubmit={handleSave}>
              <div className="admin-detail-grid">
                <div>
                  <dt>Genres</dt>
                  <dd>
                    {detail.data.item.genres.length > 0
                      ? detail.data.item.genres.join(", ")
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>TMDB score</dt>
                  <dd>{detail.data.item.vote_average}</dd>
                </div>
                <div>
                  <dt>Last updated</dt>
                  <dd>
                    {new Date(
                      detail.data.item.metadata_updated_at,
                    ).toLocaleString()}
                  </dd>
                </div>
              </div>

              <div className="admin-edit-fields">
                <Input
                  id="catalogue-edit-title"
                  name="title"
                  label={selected.mediaType === "movie" ? "Title" : "Name"}
                  required
                  value={titleValue}
                  onChange={(event) => setTitleValue(event.target.value)}
                />
                <Input
                  id="catalogue-edit-original-title"
                  name="original_title"
                  label={
                    selected.mediaType === "movie"
                      ? "Original title"
                      : "Original name"
                  }
                  value={originalTitleValue}
                  onChange={(event) =>
                    setOriginalTitleValue(event.target.value)
                  }
                />
                <Input
                  id="catalogue-edit-release-date"
                  name="release_date"
                  type="date"
                  label={
                    selected.mediaType === "movie"
                      ? "Release date"
                      : "First air date"
                  }
                  value={releaseDateValue}
                  onChange={(event) => setReleaseDateValue(event.target.value)}
                />
                {selected.mediaType === "movie" ? (
                  <Input
                    id="catalogue-edit-runtime"
                    name="runtime"
                    type="number"
                    min={0}
                    label="Runtime (minutes)"
                    value={runtimeValue}
                    onChange={(event) => setRuntimeValue(event.target.value)}
                  />
                ) : (
                  <>
                    <Input
                      id="catalogue-edit-last-air-date"
                      name="last_air_date"
                      type="date"
                      label="Last air date"
                      value={lastAirDateValue}
                      onChange={(event) =>
                        setLastAirDateValue(event.target.value)
                      }
                    />
                    <Input
                      id="catalogue-edit-seasons"
                      name="number_of_seasons"
                      type="number"
                      min={0}
                      label="Seasons"
                      value={seasonsValue}
                      onChange={(event) => setSeasonsValue(event.target.value)}
                    />
                    <Input
                      id="catalogue-edit-episodes"
                      name="number_of_episodes"
                      type="number"
                      min={0}
                      label="Episodes"
                      value={episodesValue}
                      onChange={(event) => setEpisodesValue(event.target.value)}
                    />
                    <Input
                      id="catalogue-edit-status"
                      name="status"
                      label="Series status"
                      value={statusValue}
                      onChange={(event) => setStatusValue(event.target.value)}
                    />
                  </>
                )}
                <Input
                  id="catalogue-edit-language"
                  name="original_language"
                  label="Original language"
                  maxLength={12}
                  value={languageValue}
                  onChange={(event) => setLanguageValue(event.target.value)}
                />
              </div>

              <label className="admin-textarea-field">
                <span>Overview</span>
                <textarea
                  rows={4}
                  value={overviewValue}
                  onChange={(event) => setOverviewValue(event.target.value)}
                />
              </label>

              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : "Save metadata"}
              </Button>
            </form>
          )}
        </aside>
      )}
    </section>
  );
}
