import { getApiData } from "./apiClient";
import type {
  CatalogueCategory,
  CatalogueCredits,
  CatalogueItem,
  CataloguePage,
  CatalogueVideo,
  CatalogueGenre,
  MediaType,
} from "../types/catalogue";

interface GenreResponse {
  movies: CatalogueGenre[];
  tv: CatalogueGenre[];
}

interface VideoResponse {
  id: number;
  results: CatalogueVideo[];
}

const categoryPaths: Record<
  MediaType,
  Partial<Record<CatalogueCategory, string>>
> = {
  movie: {
    trending: "movies/trending/",
    popular: "movies/popular/",
    upcoming: "movies/upcoming/",
    "top-rated": "movies/top-rated/",
  },
  tv: {
    trending: "tv/trending/",
    popular: "tv/popular/",
    "top-rated": "tv/top-rated/",
  },
};

export function getCatalogueList(
  mediaType: MediaType,
  category: CatalogueCategory,
  page = 1,
): Promise<CataloguePage> {
  const path = categoryPaths[mediaType][category];
  if (!path)
    throw new Error(`Unsupported catalogue section: ${mediaType}/${category}`);
  return getApiData<CataloguePage>(`/catalogue/${path}?page=${page}`);
}

export function searchCatalogue(
  query: string,
  page = 1,
): Promise<CataloguePage> {
  const params = new URLSearchParams({ query, page: String(page) });
  return getApiData<CataloguePage>(`/catalogue/search/?${params.toString()}`);
}

export function getCatalogueGenres(): Promise<GenreResponse> {
  return getApiData<GenreResponse>("/catalogue/genres/");
}

export function getMovieDetails(tmdbId: number): Promise<CatalogueItem> {
  return getApiData<CatalogueItem>(`/catalogue/movies/${tmdbId}/`);
}

export function getTVDetails(tmdbId: number): Promise<CatalogueItem> {
  return getApiData<CatalogueItem>(`/catalogue/tv/${tmdbId}/`);
}

export function getCredits(
  mediaType: MediaType,
  tmdbId: number,
): Promise<CatalogueCredits> {
  return getApiData<CatalogueCredits>(
    `/catalogue/${mediaType === "movie" ? "movies" : "tv"}/${tmdbId}/credits/`,
  );
}

export function getMovieVideos(tmdbId: number): Promise<VideoResponse> {
  return getApiData<VideoResponse>(`/catalogue/movies/${tmdbId}/videos/`);
}
