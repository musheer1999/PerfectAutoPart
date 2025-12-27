import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type PurchaseProductRequest } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useProducts() {
  return useQuery({
    queryKey: [api.products.list.path],
    queryFn: async () => {
      const res = await fetch(api.products.list.path);
      if (!res.ok) throw new Error("Failed to fetch products");
      return api.products.list.responses[200].parse(await res.json());
    },
  });
}

// Separate hook for searching to be used in forms
export function useProductSearch(query: string) {
  return useQuery({
    queryKey: [api.products.search.path, query],
    queryFn: async () => {
      if (!query || query.length < 2) return null;
      const url = buildUrl(`${api.products.search.path}?query=${encodeURIComponent(query)}`);
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Search failed");
      return api.products.search.responses[200].parse(await res.json());
    },
    enabled: !!query && query.length >= 2,
    retry: false,
  });
}

export function usePurchaseProduct() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: PurchaseProductRequest) => {
      // Validate with Zod schema from routes before sending
      const validated = api.products.purchase.input.parse(data);
      
      const res = await fetch(api.products.purchase.path, {
        method: api.products.purchase.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to process purchase");
      }
      
      // Success response can be 200 (update) or 201 (create)
      if (res.status === 201) {
        return api.products.purchase.responses[201].parse(await res.json());
      }
      return api.products.purchase.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.products.list.path] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/inventory"] });
      toast({
        title: "Stock Updated",
        description: "Product inventory has been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Purchase Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
