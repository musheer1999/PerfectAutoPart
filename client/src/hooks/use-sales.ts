import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type SaleTransactionRequest } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useCreateSale() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: SaleTransactionRequest) => {
      const validated = api.sales.create.input.parse(data);
      
      const res = await fetch(api.sales.create.path, {
        method: api.sales.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || "Failed to process sale");
      }
      
      return api.sales.create.responses[201].parse(await res.json());
    },
    onSuccess: (data) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/profit"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/inventory"] });
      
      toast({
        title: "Sale Recorded!",
        description: `Total Profit: $${data.totalProfit.toFixed(2)}. Remaining Stock: ${data.remainingStock}`,
        variant: "default",
        className: "bg-green-600 text-white border-none",
      });
    },
    onError: (error) => {
      toast({
        title: "Transaction Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
