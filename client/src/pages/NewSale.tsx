import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saleTransactionSchema, type SaleTransactionRequest } from "@shared/schema";
import { useCreateSale } from "@/hooks/use-sales";
import { useProductSearch } from "@/hooks/use-products";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, DollarSign, Package, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

function useDebounceValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function NewSale() {
  const { toast } = useToast();
  const saleMutation = useCreateSale();

  const form = useForm<SaleTransactionRequest>({
    resolver: zodResolver(saleTransactionSchema),
    defaultValues: {
      identifier: "",
      sellingPrice: 0,
      quantity: 1,
    },
  });

  const watchedIdentifier = form.watch("identifier");
  const debouncedIdentifier = useDebounceValue(watchedIdentifier, 500);
  const { data: product, isFetching: isSearching } = useProductSearch(debouncedIdentifier || "");

  const [availableStock, setAvailableStock] = useState<number | null>(null);

  useEffect(() => {
    if (product) {
      setAvailableStock(product.totalQuantity);
      toast({
        title: "Product Loaded",
        description: `Selling: ${product.name} (Stock: ${product.totalQuantity})`,
      });
    } else {
      setAvailableStock(null);
    }
  }, [product, toast]);

  const onSubmit = (data: SaleTransactionRequest) => {
    if (availableStock !== null && data.quantity > availableStock) {
      form.setError("quantity", { 
        type: "manual", 
        message: `Only ${availableStock} units available.` 
      });
      return;
    }
    
    saleMutation.mutate(data, {
      onSuccess: () => {
        form.reset();
        setAvailableStock(null);
      },
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold font-display text-foreground">New Sale</h2>
        <p className="text-muted-foreground mt-1">Process a new sales transaction.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-border/50 shadow-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Transaction Details</CardTitle>
                <CardDescription>Enter product ID to begin sale.</CardDescription>
              </div>
              <div className="h-10 w-10 bg-accent/10 rounded-full flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-accent" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Identifier</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input placeholder="Unique ID or Product ID..." {...field} />
                          {isSearching && (
                            <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="sellingPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Selling Price ($)</FormLabel>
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
                </div>

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    disabled={saleMutation.isPending || !product}
                    className="w-full bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/25 hover:shadow-xl hover:shadow-accent/30 transition-all"
                  >
                    {saleMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing Sale...
                      </>
                    ) : (
                      "Complete Sale"
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Product Preview Card */}
        <div className="space-y-6">
          <Card className={`border-border/50 shadow-sm transition-all duration-300 ${product ? 'bg-primary/5 border-primary/20' : 'bg-muted/30'}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Product Preview</CardTitle>
            </CardHeader>
            <CardContent>
              {product ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-foreground">{product.name}</h3>
                    <p className="text-sm text-muted-foreground">{product.company}</p>
                  </div>
                  
                  <div className="space-y-2 pt-2 border-t border-border/50">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Avg Buy Price:</span>
                      <span className="font-medium font-mono">${product.averageBuyPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Available Stock:</span>
                      <span className={`font-bold font-mono ${product.totalQuantity < 10 ? 'text-destructive' : 'text-emerald-600'}`}>
                        {product.totalQuantity} units
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-32 flex flex-col items-center justify-center text-muted-foreground/50">
                  <Package className="w-10 h-10 mb-2" />
                  <span className="text-sm">Scan product to view details</span>
                </div>
              )}
            </CardContent>
          </Card>

          {availableStock !== null && availableStock < 5 && availableStock > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-amber-800">Low Stock Warning</h4>
                <p className="text-xs text-amber-700/80 mt-1">Consider restocking this item soon.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
