export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "ADMIN" | "USER";
  account_status: "ACTIVE" | "SUSPENDED" | "DISABLED";
  date_joined: string;
}

export interface AdminUser extends UserProfile {
  is_active: boolean;
  last_login: string | null;
}

export interface AdminUserActivity {
  libraryCount: number;
  watchHistoryCount: number;
  reviewCount: number;
  collectionCount: number;
}

export interface AdminRecentUser {
  id: number;
  username: string;
  role: "ADMIN" | "USER";
  account_status: "ACTIVE" | "SUSPENDED" | "DISABLED";
  date_joined: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  adminUsers: number;
  totalMovies: number;
  totalTvShows: number;
  totalLibraryEntries: number;
  totalReviews: number;
  recentUsers: AdminRecentUser[];
}

export interface AdminCatalogueItem {
  id: number;
  media_type: "MOVIE" | "TV";
  tmdb_id: number;
  title: string;
  release_date: string | null;
  runtime: number | null;
  number_of_seasons: number | null;
  status: string;
  vote_average: number;
  poster_url: string | null;
  metadata_updated_at: string;
}

export interface AdminCatalogueDetail {
  id: number;
  media_type: "MOVIE" | "TV";
  tmdb_id: number;
  title: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview: string;
  release_date?: string | null;
  first_air_date?: string | null;
  last_air_date?: string | null;
  runtime?: number | null;
  number_of_seasons?: number | null;
  number_of_episodes?: number | null;
  status?: string;
  original_language: string;
  vote_average: string | number;
  popularity: string | number;
  poster_path: string;
  poster_url: string | null;
  backdrop_path: string;
  genres: string[];
  metadata_updated_at: string;
}
