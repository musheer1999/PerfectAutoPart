import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { purchaseProductSchema, type PurchaseProductRequest } from "@shared/schema";
import { usePurchaseProduct, useProductSearch } from "@/hooks/use-products";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Search, CheckCircle, PackagePlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useDebounce } from "@/hooks/use-debounce"; // We'll implement this simple hook inline or use standard
import { useToast } from "@/hooks/use-toast";

// Simple debounce hook for search
function useDebounceValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function PurchaseEntry() {
  const { toast } = useToast();
  const purchaseMutation = usePurchaseProduct();

  const form = useForm<PurchaseProductRequest>({
    resolver: zodResolver(purchaseProductSchema),
    defaultValues: {
      name: "",
      company: "",
      productId: "",
      uniqueId: "",
      buyPrice: 0,
      quantity: 1,
      mrp: 0,
    },
  });

  // Watch fields for auto-search
  const watchedProductId = form.watch("productId");
  const watchedUniqueId = form.watch("uniqueId");
  
  // Debounce search query
  const debouncedProductId = useDebounceValue(watchedProductId, 500);
  const debouncedUniqueId = useDebounceValue(watchedUniqueId, 500);
  
  // Search hook - prefer uniqueId if available, else productId
  const searchQuery = debouncedUniqueId || debouncedProductId;
  const { data: foundProduct, isFetching: isSearching } = useProductSearch(searchQuery || "");

  // Auto-fill effect
  useEffect(() => {
    if (foundProduct) {
      form.setValue("name", foundProduct.name);
      form.setValue("company", foundProduct.company);
      // Optional: flash a toast
      toast({
        title: "Product Found",
        description: `Auto-filled details for ${foundProduct.name}`,
        duration: 2000,
      });
    }
  }, [foundProduct, form, toast]);

  const onSubmit = (data: PurchaseProductRequest) => {
    purchaseMutation.mutate(data, {
      onSuccess: () => {
        form.reset();
      },
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold font-display text-foreground">Purchase Entry</h2>
        <p className="text-muted-foreground mt-1">Record new stock arrivals or update existing inventory.</p>
      </div>

      <Card className="border-border/50 shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Product Details</CardTitle>
              <CardDescription>Enter product information below. ID fields will auto-search.</CardDescription>
            </div>
            <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center">
              <PackagePlus className="w-5 h-5 text-primary" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="uniqueId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unique ID (Slug/Barcode)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input placeholder="Scan or type..." {...field} />
                          {isSearching && (
                            <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                          )}
                          {!isSearching && foundProduct && (
                            <CheckCircle className="absolute right-3 top-2.5 h-4 w-4 text-emerald-500" />
                          )}
                        </div>
                      </FormControl>
                      <FormDescription>Primary lookup field.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="productId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product ID (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Secondary ID..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Wireless Mouse" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="company"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company/Brand</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Logitech" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="buyPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Buy Price ($)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="mrp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>MRP (Optional)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end pt-4">
                <Button 
                  type="submit" 
                  disabled={purchaseMutation.isPending}
                  className="w-full md:w-auto px-8 bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all"
                >
                  {purchaseMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Adding to Inventory...
                    </>
                  ) : (
                    "Add Purchase"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
