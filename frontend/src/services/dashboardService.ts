import { apiRequest } from "./apiClient";
import type { PersonalDashboardStats } from "../types/dashboard";

export function getPersonalDashboard(): Promise<PersonalDashboardStats> {
  return apiRequest<PersonalDashboardStats>("/dashboard/");
}
