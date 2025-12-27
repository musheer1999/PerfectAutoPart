import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  company: text("company").notNull(),
  productId: text("product_id"), // Optional user-provided ID
  uniqueId: text("unique_id").notNull().unique(), // System generated or user provided, unique slug
  totalQuantity: integer("total_quantity").notNull().default(0),
  averageBuyPrice: real("average_buy_price").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const purchases = pgTable("purchases", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id).notNull(),
  buyPrice: real("buy_price").notNull(),
  quantity: integer("quantity").notNull(),
  date: timestamp("date").defaultNow().notNull(),
});

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id).notNull(),
  sellingPrice: real("selling_price").notNull(),
  quantity: integer("quantity").notNull(),
  profitPerUnit: real("profit_per_unit").notNull(),
  totalProfit: real("total_profit").notNull(),
  date: timestamp("date").defaultNow().notNull(),
});

// Relations
export const productsRelations = relations(products, ({ many }) => ({
  purchases: many(purchases),
  sales: many(sales),
}));

export const purchasesRelations = relations(purchases, ({ one }) => ({
  product: one(products, {
    fields: [purchases.productId],
    references: [products.id],
  }),
}));

export const salesRelations = relations(sales, ({ one }) => ({
  product: one(sales, {
    fields: [sales.productId],
    references: [products.id],
  }),
}));

// Schemas
export const insertProductSchema = createInsertSchema(products).omit({ 
  id: true, 
  createdAt: true, 
  totalQuantity: true, 
  averageBuyPrice: true 
});

export const insertPurchaseSchema = createInsertSchema(purchases).omit({ 
  id: true, 
  date: true 
});

export const insertSaleSchema = createInsertSchema(sales).omit({ 
  id: true, 
  date: true,
  profitPerUnit: true,
  totalProfit: true
});

// Types
export type Product = typeof products.$inferSelect;
export type Purchase = typeof purchases.$inferSelect;
export type Sale = typeof sales.$inferSelect;

// Request/Response Types
export const purchaseProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  company: z.string().min(1, "Company is required"),
  productId: z.string().optional(),
  uniqueId: z.string().optional(),
  buyPrice: z.coerce.number().min(0, "Buy price must be positive"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  mrp: z.coerce.number().optional(), // kept for UI compatibility if needed, though not stored in main schema based on requirements
});

export const saleTransactionSchema = z.object({
  identifier: z.string().min(1, "Product identifier is required"), // Can be uniqueID or productID
  sellingPrice: z.coerce.number().min(0, "Selling price must be positive"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
});

export type PurchaseProductRequest = z.infer<typeof purchaseProductSchema>;
export type SaleTransactionRequest = z.infer<typeof saleTransactionSchema>;

export type ProfitStats = {
  currentMonthProfit: number;
  yearlyProfit: number;
  monthlyData: { month: string; profit: number }[];
};

export type InventoryStats = {
  totalValue: number;
  products: Product[];
};
