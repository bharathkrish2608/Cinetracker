import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  addToLibrary,
  getLibrary,
  removeFromLibrary,
  updateLibraryEntry,
} from "../../services/libraryService";
import type { LibraryMediaType, MediaWatchStatus } from "../../types/api";
import { ErrorMessage, errorMessage } from "../common/ErrorMessage";
import "./library.css";

const statuses: Array<{ value: MediaWatchStatus; label: string }> = [
  { value: "WANT_TO_WATCH", label: "Want to watch" },
  { value: "WATCHING", label: "Watching" },
  { value: "WATCHED", label: "Watched" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "DROPPED", label: "Dropped" },
];

export function LibraryStatusControl({
  mediaType,
  tmdbId,
}: {
  mediaType: LibraryMediaType;
  tmdbId: number;
}) {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");

  const libraryQuery = useQuery({
    queryKey: ["library-entry", mediaType, tmdbId],
    queryFn: () => getLibrary({ media_type: mediaType, tmdb_id: tmdbId }),
    enabled: Boolean(user),
    retry: false,
  });

  const currentEntry = libraryQuery.data?.results[0] ?? null;

  const mutation = useMutation({
    mutationFn: async (status: MediaWatchStatus) => {
      const existing = await getLibrary({
        media_type: mediaType,
        tmdb_id: tmdbId,
      });
      const entry = existing.results[0];
      if (entry) return updateLibraryEntry(entry.id, status);
      return addToLibrary({ media_type: mediaType, tmdb_id: tmdbId, status });
    },
    onSuccess: (result) => {
      setError("");
      queryClient.setQueryData(["library-entry", mediaType, tmdbId], {
        count: 1,
        results: [result.entry],
      });
      queryClient.invalidateQueries({ queryKey: ["library-list"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  const removal = useMutation({
    mutationFn: () => {
      if (!currentEntry)
        return Promise.reject(new Error("Library entry not found."));
      return removeFromLibrary(currentEntry.id);
    },
    onSuccess: () => {
      setError("");
      queryClient.setQueryData(["library-entry", mediaType, tmdbId], {
        count: 0,
        results: [],
      });
      queryClient.invalidateQueries({ queryKey: ["library-list"] });
    },
    onError: (requestError) => setError(errorMessage(requestError)),
  });

  function handleStatusChange(status: MediaWatchStatus) {
    if (!user) {
      navigate("/login", {
        replace: false,
        state: { from: location.pathname },
      });
      return;
    }
    mutation.mutate(status);
  }

  function handleAdd() {
    handleStatusChange("WANT_TO_WATCH");
  }

  if (isLoading) {
    return (
      <div className="library-status-control">
        <button
          type="button"
          className="library-status-control__button"
          disabled
        >
          Checking account...
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="library-status-control">
        <button
          type="button"
          className="library-status-control__button"
          onClick={handleAdd}
        >
          Add to library
        </button>
      </div>
    );
  }

  return (
    <div className="library-status-control">
      {currentEntry ? (
        <>
          <label htmlFor={`library-status-${mediaType}-${tmdbId}`}>
            Library status
          </label>
          <select
            id={`library-status-${mediaType}-${tmdbId}`}
            value={currentEntry.status}
            disabled={mutation.isPending}
            onChange={(event) =>
              handleStatusChange(event.target.value as MediaWatchStatus)
            }
          >
            {statuses.map((status) => (
              <option value={status.value} key={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="library-status-control__remove"
            disabled={removal.isPending}
            onClick={() => removal.mutate()}
          >
            Remove
          </button>
        </>
      ) : (
        <>
          <select
            id={`library-status-${mediaType}-${tmdbId}`}
            aria-label="Choose library status"
            defaultValue="WANT_TO_WATCH"
            onChange={(event) =>
              handleStatusChange(event.target.value as MediaWatchStatus)
            }
          >
            {statuses.map((status) => (
              <option value={status.value} key={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="library-status-control__button"
            disabled={mutation.isPending}
            onClick={handleAdd}
          >
            Add to library
          </button>
        </>
      )}
      <ErrorMessage message={error} />
    </div>
  );
}
