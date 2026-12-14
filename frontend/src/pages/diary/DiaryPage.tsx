import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Loading } from "../../components/common/Loading";
import {
  ErrorMessage,
  errorMessage,
} from "../../components/common/ErrorMessage";
import {
  addWatchHistory,
  deleteWatchHistory,
  getWatchHistory,
  updateWatchHistory,
} from "../../services/libraryService";
import type { LibraryMediaType } from "../../types/api";
import "./diary.css";

export function DiaryPage() {
  const queryClient = useQueryClient();
  const [mediaType, setMediaType] = useState<LibraryMediaType>("MOVIE");
  const [tmdbId, setTmdbId] = useState("");
  const [watchedDate, setWatchedDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const history = useQuery({
    queryKey: ["watch-history"],
    queryFn: () => getWatchHistory(),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      addWatchHistory({
        media_type: mediaType,
        tmdb_id: Number(tmdbId),
        watched_date: watchedDate,
        notes,
      }),
    onSuccess: () => {
      setError("");
      setTmdbId("");
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["watch-history"] });
      queryClient.invalidateQueries({ queryKey: ["library-list"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  const editMutation = useMutation({
    mutationFn: () => {
      if (editingId === null) throw new Error("No diary entry selected.");
      return updateWatchHistory(editingId, {
        watched_date: editDate,
        notes: editNotes,
      });
    },
    onSuccess: () => {
      setEditingId(null);
      setError("");
      queryClient.invalidateQueries({ queryKey: ["watch-history"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  const deleteMutation = useMutation({
    mutationFn: (entryId: number) => deleteWatchHistory(entryId),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["watch-history"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  function submitAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^\d+$/.test(tmdbId) || Number(tmdbId) < 1) {
      setError("Enter a valid TMDB ID.");
      return;
    }
    addMutation.mutate();
  }

  function beginEdit(entryId: number, date: string, existingNotes: string) {
    setEditingId(entryId);
    setEditDate(date);
    setEditNotes(existingNotes);
  }

  return (
    <section className="page-width diary-page">
      <div className="diary-page__heading">
        <div>
          <p className="eyebrow">CineTrack / Diary</p>
          <h1 className="display-type">What you've watched.</h1>
        </div>
        <p>{history.data?.count ?? 0} viewings</p>
      </div>

      <form className="diary-add" onSubmit={submitAdd}>
        <label className="diary-field">
          <span>Media</span>
          <select
            value={mediaType}
            onChange={(event) =>
              setMediaType(event.target.value as LibraryMediaType)
            }
          >
            <option value="MOVIE">Movie</option>
            <option value="TV">TV show</option>
          </select>
        </label>
        <Input
          id="diary-tmdb-id"
          name="tmdb_id"
          label="TMDB ID"
          inputMode="numeric"
          required
          value={tmdbId}
          onChange={(event) => setTmdbId(event.target.value)}
        />
        <Input
          id="diary-date"
          name="watched_date"
          label="Watched date"
          type="date"
          required
          max={new Date().toISOString().slice(0, 10)}
          value={watchedDate}
          onChange={(event) => setWatchedDate(event.target.value)}
        />
        <label className="diary-field diary-field--notes">
          <span>Notes</span>
          <textarea
            value={notes}
            maxLength={2000}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="A few private words about this viewing"
          />
        </label>
        <ErrorMessage message={error} />
        <Button type="submit" disabled={addMutation.isPending}>
          {addMutation.isPending ? "Adding..." : "Record viewing"}
        </Button>
      </form>

      {history.isPending && <Loading label="Loading watch diary" />}
      {history.isError && (
        <ErrorMessage message={errorMessage(history.error)} />
      )}
      {history.data?.results.length === 0 && (
        <div className="diary-empty">
          <h2 className="display-type">No viewings recorded.</h2>
          <p>Add a title above to begin a new diary entry.</p>
        </div>
      )}

      {history.data && history.data.results.length > 0 && (
        <div className="diary-list">
          {history.data.results.map((entry) => (
            <article className="diary-entry" key={entry.id}>
              {entry.poster_url ? (
                <img src={entry.poster_url} alt={`${entry.title} poster`} />
              ) : (
                <div className="diary-entry__poster-missing">No poster</div>
              )}
              <div className="diary-entry__body">
                <p className="eyebrow">
                  {entry.media_type === "MOVIE" ? "Film" : "Television"}
                </p>
                <h2 className="display-type">{entry.title}</h2>
                {editingId === entry.id ? (
                  <div className="diary-edit">
                    <Input
                      id={`diary-edit-date-${entry.id}`}
                      name="watched_date"
                      label="Watched date"
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      value={editDate}
                      onChange={(event) => setEditDate(event.target.value)}
                    />
                    <label className="diary-field diary-field--notes">
                      <span>Notes</span>
                      <textarea
                        maxLength={2000}
                        value={editNotes}
                        onChange={(event) => setEditNotes(event.target.value)}
                      />
                    </label>
                    <div className="diary-edit__actions">
                      <Button
                        type="button"
                        disabled={editMutation.isPending}
                        onClick={() => editMutation.mutate()}
                      >
                        {editMutation.isPending ? "Saving..." : "Save"}
                      </Button>
                      <Button
                        type="button"
                        variant="quiet"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                    {editMutation.isError && (
                      <ErrorMessage
                        message={errorMessage(editMutation.error)}
                      />
                    )}
                  </div>
                ) : (
                  <>
                    <time dateTime={entry.watched_date}>
                      {new Date(
                        `${entry.watched_date}T12:00:00`,
                      ).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </time>
                    {entry.notes && (
                      <p className="diary-entry__notes">{entry.notes}</p>
                    )}
                    <div className="diary-entry__actions">
                      <button
                        type="button"
                        onClick={() =>
                          beginEdit(entry.id, entry.watched_date, entry.notes)
                        }
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
