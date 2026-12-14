import { apiRequest } from "./apiClient";
import type {
  CollectionItem,
  Phase5MediaType,
  UserCollection,
  UserTitleReview,
} from "../types/phase5";

interface ReviewResponse {
  review: UserTitleReview;
}

interface ReviewListResponse {
  count: number;
  results: UserTitleReview[];
}

interface CollectionListResponse {
  count: number;
  results: UserCollection[];
}

interface CollectionResponse {
  collection: UserCollection;
}

interface CollectionDetailResponse {
  collection: UserCollection;
  items: CollectionItem[];
}

interface CollectionItemResponse {
  item: CollectionItem;
}

export function getUserReview(
  mediaType: Phase5MediaType,
  tmdbId: number,
): Promise<ReviewListResponse> {
  const params = new URLSearchParams({
    media_type: mediaType,
    tmdb_id: String(tmdbId),
  });
  return apiRequest<ReviewListResponse>(`/reviews/?${params.toString()}`);
}

export function saveUserReview(input: {
  media_type: Phase5MediaType;
  tmdb_id: number;
  rating?: number | null;
  review_text?: string;
}): Promise<ReviewResponse> {
  return apiRequest<ReviewResponse>("/reviews/", {
    method: "POST",
    body: input,
  });
}

export function updateUserReview(
  reviewId: number,
  input: { rating?: number | null; review_text?: string },
): Promise<ReviewResponse> {
  return apiRequest<ReviewResponse>(`/reviews/${reviewId}/`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteUserReview(
  reviewId: number,
): Promise<{ removed: boolean }> {
  return apiRequest<{ removed: boolean }>(`/reviews/${reviewId}/`, {
    method: "DELETE",
  });
}

export function getCollections(): Promise<CollectionListResponse> {
  return apiRequest<CollectionListResponse>("/collections/");
}

export function createCollection(input: {
  name: string;
  description?: string;
}): Promise<CollectionResponse> {
  return apiRequest<CollectionResponse>("/collections/", {
    method: "POST",
    body: input,
  });
}

export function getCollection(
  collectionId: number,
): Promise<CollectionDetailResponse> {
  return apiRequest<CollectionDetailResponse>(`/collections/${collectionId}/`);
}

export function updateCollection(
  collectionId: number,
  input: { name?: string; description?: string },
): Promise<CollectionResponse> {
  return apiRequest<CollectionResponse>(`/collections/${collectionId}/`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteCollection(
  collectionId: number,
): Promise<{ removed: boolean }> {
  return apiRequest<{ removed: boolean }>(`/collections/${collectionId}/`, {
    method: "DELETE",
  });
}

export function addCollectionItem(
  collectionId: number,
  input: { media_type: Phase5MediaType; tmdb_id: number },
): Promise<CollectionItemResponse> {
  return apiRequest<CollectionItemResponse>(
    `/collections/${collectionId}/items/`,
    { method: "POST", body: input },
  );
}

export function removeCollectionItem(
  collectionId: number,
  itemId: number,
): Promise<{ removed: boolean }> {
  return apiRequest<{ removed: boolean }>(
    `/collections/${collectionId}/items/${itemId}/`,
    { method: "DELETE" },
  );
}
