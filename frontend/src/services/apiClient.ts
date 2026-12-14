import { environment } from "../utils/environment";
import type { ApiEnvelope, ApiErrorPayload } from "../types/api";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly details: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  refreshOnUnauthorized?: boolean;
}

async function getCsrfToken(): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${environment.apiBaseUrl}/auth/csrf/`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(
      "The CineTrack API could not be reached.",
      0,
      "NETWORK_ERROR",
      null,
    );
  }

  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<{
    csrfToken: string;
  }> | null;
  const token = envelope?.data?.csrfToken;
  if (!response.ok || !token) {
    throw new ApiError(
      envelope?.error?.message ?? "Could not initialize secure requests.",
      response.status,
      envelope?.error?.code ?? "CSRF_BOOTSTRAP_FAILED",
      envelope?.error?.details ?? null,
    );
  }
  return token;
}

async function sendRequest(
  path: string,
  options: ApiRequestOptions,
): Promise<Response> {
  const method = options.method ?? "GET";
  const headers = new Headers({ Accept: "application/json" });
  let body: string | undefined;

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }
  if (method !== "GET") {
    headers.set("X-CSRFToken", await getCsrfToken());
  }

  try {
    return await fetch(`${environment.apiBaseUrl}${path}`, {
      method,
      body,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError(
      "The CineTrack API could not be reached.",
      0,
      "NETWORK_ERROR",
      null,
    );
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const envelope = (await response
    .json()
    .catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !envelope?.data) {
    const error: ApiErrorPayload | null = envelope?.error ?? null;
    throw new ApiError(
      error?.message ?? "The request could not be completed.",
      response.status,
      error?.code ?? "REQUEST_FAILED",
      error?.details ?? null,
    );
  }
  return envelope.data;
}

let refreshPromise: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = sendRequest("/auth/refresh/", {
      method: "POST",
      body: {},
      refreshOnUnauthorized: false,
    })
      .then((response) => parseResponse(response))
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const response = await sendRequest(path, options);
  const canRefresh = options.refreshOnUnauthorized !== false;
  if (response.status === 401 && canRefresh && path !== "/auth/refresh/") {
    try {
      await refreshSession();
      return parseResponse<T>(await sendRequest(path, options));
    } catch {
      throw await responseError(response);
    }
  }
  return parseResponse<T>(response);
}

async function responseError(response: Response): Promise<ApiError> {
  const envelope = (await response
    .clone()
    .json()
    .catch(() => null)) as ApiEnvelope<unknown> | null;
  return new ApiError(
    envelope?.error?.message ?? "Authentication is required.",
    response.status,
    envelope?.error?.code ?? "AUTHENTICATION_REQUIRED",
    envelope?.error?.details ?? null,
  );
}

export function getApiData<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { refreshOnUnauthorized: false });
}
