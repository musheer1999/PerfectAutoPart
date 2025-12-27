import { useProfitStats, useInventoryStats } from "@/hooks/use-dashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Loader2, TrendingUp, DollarSign, Package, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

function StatCard({ title, value, subtext, icon: Icon, delay = 0, trend }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          <div className="p-2 bg-primary/10 rounded-lg">
            <Icon className="h-4 w-4 text-primary" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold font-display tracking-tight">${value}</div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            {trend && <TrendingUp className="w-3 h-3 text-emerald-500" />}
            {subtext}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function Dashboard() {
  const { data: profit, isLoading: loadingProfit } = useProfitStats();
  const { data: inventory, isLoading: loadingInventory } = useInventoryStats();

  if (loadingProfit || loadingInventory) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profit || !inventory) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
        <p>Failed to load dashboard data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground font-display">Dashboard</h2>
        <p className="text-muted-foreground mt-1">
          Overview of your financial performance and stock levels.
        </p>
      </div>

      <Tabs defaultValue="profit" className="space-y-6">
        <TabsList className="bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="profit" className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
            Profit Analytics
          </TabsTrigger>
          <TabsTrigger value="inventory" className="rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
            Inventory Management
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profit" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <StatCard 
              title="Current Month Profit" 
              value={profit.currentMonthProfit.toFixed(2)} 
              subtext="Net earnings this month"
              icon={DollarSign}
              delay={0.1}
              trend
            />
            <StatCard 
              title="Yearly Profit" 
              value={profit.yearlyProfit.toFixed(2)} 
              subtext="Total earnings this year"
              icon={TrendingUp}
              delay={0.2}
            />
            <StatCard 
              title="Inventory Value" 
              value={inventory.totalValue.toFixed(2)} 
              subtext="Total assets in stock"
              icon={Package}
              delay={0.3}
            />
          </div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <Card className="col-span-4 border-border/50 shadow-sm">
              <CardHeader>
                <CardTitle>Profit Overview</CardTitle>
                <CardDescription>
                  Monthly breakdown of your sales performance.
                </CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={profit.monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.1)" />
                      <XAxis 
                        dataKey="name" 
                        stroke="hsl(var(--muted-foreground))" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                        dy={10}
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                        tickFormatter={(value) => `$${value}`}
                        dx={-10}
                      />
                      <Tooltip 
                        cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          boxShadow: 'var(--shadow-lg)'
                        }}
                      />
                      <Bar dataKey="profit" radius={[6, 6, 0, 0]} maxBarSize={60}>
                        {profit.monthlyData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.profit >= 0 ? 'hsl(var(--primary))' : 'hsl(var(--destructive))'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="inventory">
          <Card className="border-border/50 shadow-sm">
            <CardHeader>
              <CardTitle>Current Stock</CardTitle>
              <CardDescription>
                Detailed list of all products and their current value.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border border-border/50">
                <Table>
                  <TableHeader className="bg-muted/30">
                    <TableRow>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Unique ID</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Avg Buy Price</TableHead>
                      <TableHead className="text-right">Total Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inventory.products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium text-foreground">{product.name}</TableCell>
                        <TableCell>{product.company}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{product.uniqueId}</TableCell>
                        <TableCell className="text-right">{product.totalQuantity}</TableCell>
                        <TableCell className="text-right">${product.averageBuyPrice.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-semibold text-primary">
                          ${product.inventoryValue.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                    {inventory.products.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                          No products found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
