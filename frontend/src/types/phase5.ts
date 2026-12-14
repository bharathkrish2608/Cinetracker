export type Phase5MediaType = "MOVIE" | "TV";

export interface UserTitleReview {
  id: number;
  media_type: Phase5MediaType;
  tmdb_id: number;
  rating: number | null;
  review_text: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface UserCollection {
  id: number;
  name: string;
  description: string;
  item_count: number;
  created_at: string;
  updated_at: string;
}

export interface CollectionItem {
  id: number;
  media_type: Phase5MediaType;
  tmdb_id: number;
  title: string;
  poster_url: string | null;
  created_at: string;
}
