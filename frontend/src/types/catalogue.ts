export type MediaType = "movie" | "tv";
export type CatalogueCategory =
  | "trending"
  | "popular"
  | "upcoming"
  | "top-rated";

export interface CatalogueGenre {
  id: number;
  name: string;
}

export interface CatalogueItem {
  id: number;
  media_type?: MediaType;
  title?: string;
  name?: string;
  display_title?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  poster_url?: string | null;
  backdrop_path?: string | null;
  backdrop_url?: string | null;
  release_date?: string;
  first_air_date?: string;
  last_air_date?: string;
  runtime?: number | null;
  number_of_seasons?: number | null;
  number_of_episodes?: number | null;
  status?: string;
  popularity?: number;
  vote_average?: number;
  original_language?: string;
  genre_ids?: number[];
  genres?: CatalogueGenre[];
}

export interface CataloguePage {
  page: number;
  total_pages: number;
  total_results: number;
  results: CatalogueItem[];
}

export interface CatalogueCredits {
  cast: CataloguePerson[];
  crew: CataloguePerson[];
}

export interface CataloguePerson {
  id: number;
  name: string;
  character?: string;
  job?: string;
  profile_path?: string | null;
  profile_url?: string | null;
}

export interface CatalogueVideo {
  key: string;
  name: string;
  site: string;
  type: string;
  official?: boolean;
}
