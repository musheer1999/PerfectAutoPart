import { Link, useLocation } from "wouter";
import { LayoutDashboard, ShoppingCart, TrendingUp, Package, Box } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Purchase Entry", href: "/purchase", icon: Box },
  { name: "New Sale", href: "/sale", icon: ShoppingCart },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="flex h-full w-72 flex-col bg-card border-r border-border/50">
      <div className="p-8 pb-4">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2.5 bg-primary/10 rounded-xl">
            <TrendingUp className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">InvenProfit</h1>
            <p className="text-xs text-muted-foreground font-medium">Manager Pro</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.name} href={item.href}>
              <button
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-medium transition-all duration-200 group relative overflow-hidden",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive ? "animate-pulse" : "group-hover:scale-110 transition-transform")} />
                {item.name}
              </button>
            </Link>
          );
        })}
      </nav>

      <div className="p-6 mt-auto">
        <div className="rounded-2xl bg-gradient-to-br from-accent/20 to-primary/10 p-5 border border-accent/10">
          <div className="flex items-center gap-3 mb-2">
            <Package className="w-8 h-8 text-accent" />
          </div>
          <p className="text-sm font-semibold text-foreground">Stock Alert</p>
          <p className="text-xs text-muted-foreground mt-1">Check inventory regularly to maintain optimal levels.</p>
        </div>
      </div>
    </div>
  );
}
