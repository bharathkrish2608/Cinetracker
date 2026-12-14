import { apiRequest } from "./apiClient";
import type {
  LibraryEntry,
  LibraryMediaType,
  MediaWatchStatus,
  WatchHistoryEntry,
} from "../types/api";

interface LibraryListResponse {
  count: number;
  results: LibraryEntry[];
}

interface LibraryEntryResponse {
  entry: LibraryEntry;
}

interface WatchHistoryListResponse {
  count: number;
  results: WatchHistoryEntry[];
}

interface WatchHistoryEntryResponse {
  entry: WatchHistoryEntry;
}

export interface LibraryFilters {
  media_type?: LibraryMediaType;
  status?: MediaWatchStatus;
  search?: string;
  sort?:
    | "date_added"
    | "title"
    | "title_desc"
    | "release_date"
    | "release_date_desc";
  tmdb_id?: number;
}

export function getLibrary(
  filters: LibraryFilters = {},
): Promise<LibraryListResponse> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const query = params.size ? `?${params.toString()}` : "";
  return apiRequest<LibraryListResponse>(`/library/${query}`);
}

export function addToLibrary(input: {
  media_type: LibraryMediaType;
  tmdb_id: number;
  status: MediaWatchStatus;
}): Promise<LibraryEntryResponse> {
  return apiRequest<LibraryEntryResponse>("/library/", {
    method: "POST",
    body: input,
  });
}

export function updateLibraryEntry(
  entryId: number,
  status: MediaWatchStatus,
): Promise<LibraryEntryResponse> {
  return apiRequest<LibraryEntryResponse>(`/library/${entryId}/`, {
    method: "PATCH",
    body: { status },
  });
}

export function removeFromLibrary(
  entryId: number,
): Promise<{ removed: boolean }> {
  return apiRequest<{ removed: boolean }>(`/library/${entryId}/`, {
    method: "DELETE",
  });
}

export function getWatchHistory(
  mediaType?: LibraryMediaType,
  search = "",
): Promise<WatchHistoryListResponse> {
  const params = new URLSearchParams();
  if (mediaType) params.set("media_type", mediaType);
  if (search.trim()) params.set("search", search.trim());
  const query = params.size ? `?${params.toString()}` : "";
  return apiRequest<WatchHistoryListResponse>(`/library/history/${query}`);
}

export function addWatchHistory(input: {
  media_type: LibraryMediaType;
  tmdb_id: number;
  watched_date: string;
  notes?: string;
}): Promise<WatchHistoryEntryResponse> {
  return apiRequest<WatchHistoryEntryResponse>("/library/history/", {
    method: "POST",
    body: input,
  });
}

export function updateWatchHistory(
  entryId: number,
  input: { watched_date?: string; notes?: string },
): Promise<WatchHistoryEntryResponse> {
  return apiRequest<WatchHistoryEntryResponse>(`/library/history/${entryId}/`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteWatchHistory(
  entryId: number,
): Promise<{ removed: boolean }> {
  return apiRequest<{ removed: boolean }>(`/library/history/${entryId}/`, {
    method: "DELETE",
  });
}
