import { apiRequest } from "./apiClient";
import type {
  AdminCatalogueDetail,
  AdminCatalogueItem,
  AdminStats,
  AdminUser,
  AdminUserActivity,
  UserProfile,
} from "../types/auth";

interface UserResponse {
  user: UserProfile;
}

interface AdminUsersResponse {
  count: number;
  results: AdminUser[];
}

interface AdminUserDetailResponse {
  user: AdminUser;
  activity: AdminUserActivity;
}

interface AdminCatalogueListResponse {
  count: number;
  results: AdminCatalogueItem[];
}

interface AdminCatalogueDetailResponse {
  item: AdminCatalogueDetail;
}

export function register(input: {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
}): Promise<UserResponse> {
  return apiRequest<UserResponse>("/auth/register/", {
    method: "POST",
    body: input,
    refreshOnUnauthorized: false,
  });
}

export function login(
  identifier: string,
  password: string,
): Promise<UserResponse> {
  return apiRequest<UserResponse>("/auth/login/", {
    method: "POST",
    body: { identifier, password },
    refreshOnUnauthorized: false,
  });
}

export function getCurrentUser(): Promise<UserResponse> {
  return apiRequest<UserResponse>("/auth/me/");
}

export function logout(): Promise<{ loggedOut: boolean }> {
  return apiRequest<{ loggedOut: boolean }>("/auth/logout/", {
    method: "POST",
    body: {},
    refreshOnUnauthorized: false,
  });
}

export function updateProfile(
  input: Partial<
    Pick<UserProfile, "username" | "email" | "first_name" | "last_name">
  >,
): Promise<UserResponse> {
  return apiRequest<UserResponse>("/auth/me/", {
    method: "PATCH",
    body: input,
  });
}

export function changePassword(input: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<{ passwordChanged: boolean }> {
  return apiRequest<{ passwordChanged: boolean }>("/auth/password/", {
    method: "POST",
    body: input,
  });
}

export function getAdminStats(): Promise<AdminStats> {
  return apiRequest<AdminStats>("/admin/stats/");
}

export function getAdminUsers(search: string): Promise<AdminUsersResponse> {
  const query = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : "";
  return apiRequest<AdminUsersResponse>(`/admin/users/${query}`);
}

export function getAdminUserDetail(
  userId: number,
): Promise<AdminUserDetailResponse> {
  return apiRequest<AdminUserDetailResponse>(`/admin/users/${userId}/`);
}

export function updateAdminUser(
  userId: number,
  input: {
    role?: UserProfile["role"];
    account_status?: UserProfile["account_status"];
  },
): Promise<{ user: AdminUser }> {
  return apiRequest<{ user: AdminUser }>(`/admin/users/${userId}/`, {
    method: "PATCH",
    body: input,
  });
}

export function getAdminCatalogue(
  mediaType: "all" | "movie" | "tv" = "all",
  search = "",
): Promise<AdminCatalogueListResponse> {
  const params = new URLSearchParams();
  if (mediaType !== "all") params.set("media_type", mediaType);
  if (search.trim()) params.set("search", search.trim());
  const query = params.size ? `?${params.toString()}` : "";
  return apiRequest<AdminCatalogueListResponse>(`/admin/catalogue/${query}`);
}

export function getAdminCatalogueDetail(
  mediaType: "movie" | "tv",
  recordId: number,
): Promise<AdminCatalogueDetailResponse> {
  return apiRequest<AdminCatalogueDetailResponse>(
    `/admin/catalogue/${mediaType}/${recordId}/`,
  );
}

export function updateAdminCatalogueItem(
  mediaType: "movie" | "tv",
  recordId: number,
  input: Record<string, string | number | null>,
): Promise<AdminCatalogueDetailResponse> {
  return apiRequest<AdminCatalogueDetailResponse>(
    `/admin/catalogue/${mediaType}/${recordId}/`,
    {
      method: "PATCH",
      body: input,
    },
  );
}
