import { useQuery } from "@tanstack/react-query";
import { getHealthStatus } from "../services/healthService";

export function useHealthStatus() {
  return useQuery({
    queryKey: ["api-health"],
    queryFn: getHealthStatus,
    staleTime: 30_000,
  });
}
