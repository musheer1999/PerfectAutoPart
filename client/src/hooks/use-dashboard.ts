import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useProfitStats() {
  return useQuery({
    queryKey: [api.dashboard.profit.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.profit.path);
      if (!res.ok) throw new Error("Failed to fetch profit stats");
      return api.dashboard.profit.responses[200].parse(await res.json());
    },
  });
}

export function useInventoryStats() {
  return useQuery({
    queryKey: [api.dashboard.inventory.path],
    queryFn: async () => {
      const res = await fetch(api.dashboard.inventory.path);
      if (!res.ok) throw new Error("Failed to fetch inventory stats");
      return api.dashboard.inventory.responses[200].parse(await res.json());
    },
  });
}
