import { getApiData } from "./apiClient";
import type { HealthStatus } from "../types/api";

export function getHealthStatus(): Promise<HealthStatus> {
  return getApiData<HealthStatus>("/health/");
}
