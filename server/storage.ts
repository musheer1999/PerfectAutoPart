import { 
  products, purchases, sales,
  type Product, type Purchase, type Sale,
  type PurchaseProductRequest, type SaleTransactionRequest 
} from "@shared/schema";
import { db } from "./db";
import { eq, or, sql, desc, and, gte, lt } from "drizzle-orm";

export interface IStorage {
  // Product Operations
  getProductByIdentifier(identifier: string): Promise<Product | undefined>;
  getProductByUniqueId(uniqueId: string): Promise<Product | undefined>;
  getAllProducts(): Promise<Product[]>;
  createOrUpdateProduct(input: PurchaseProductRequest): Promise<Product>;
  
  // Sales Operations
  createSale(input: SaleTransactionRequest): Promise<{ sale: Sale, product: Product }>;
  
  // Dashboard Stats
  getProfitStats(): Promise<{
    currentMonthProfit: number;
    yearlyProfit: number;
    monthlyData: { name: string; profit: number }[];
  }>;
  getInventoryStats(): Promise<{
    totalValue: number;
    products: (Product & { inventoryValue: number })[];
  }>;
}

export class DatabaseStorage implements IStorage {
  async getProductByIdentifier(identifier: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(
      or(
        eq(products.uniqueId, identifier),
        eq(products.productId, identifier)
      )
    );
    return product;
  }

  async getProductByUniqueId(uniqueId: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.uniqueId, uniqueId));
    return product;
  }

  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(desc(products.createdAt));
  }

  async createOrUpdateProduct(input: PurchaseProductRequest): Promise<Product> {
    // 1. Determine Unique ID
    let uniqueId = input.uniqueId;
    if (!uniqueId) {
      // Generate: slug of name + company + (productId or '')
      const raw = `${input.name} ${input.company} ${input.productId || ''}`.trim();
      uniqueId = raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    // 2. Check if product exists
    // We check by uniqueId directly, OR if productId is provided, check by that too
    const existing = await this.getProductByIdentifier(input.productId || uniqueId);

    if (existing) {
      // Recalculate Average Buy Price
      // newAvg = ((oldAvg * oldQty) + (newBuyPrice * newQty)) / totalQty
      const oldTotalVal = existing.averageBuyPrice * existing.totalQuantity;
      const newBuyVal = input.buyPrice * input.quantity;
      const newTotalQty = existing.totalQuantity + input.quantity;
      const newAvgPrice = (oldTotalVal + newBuyVal) / newTotalQty;

      const [updated] = await db.update(products)
        .set({
          totalQuantity: newTotalQty,
          averageBuyPrice: newAvgPrice,
          // Optional: update name/company if they changed? Requirement says "Auto-fill", implies we assume they match or we update. 
          // Let's NOT update identity fields to avoid overwriting with bad data, unless it's a direct match by ID and we want to correct typos. 
          // For safety in this MVP, we just update stock and price.
        })
        .where(eq(products.id, existing.id))
        .returning();
      
      // Record Purchase
      await db.insert(purchases).values({
        productId: existing.id,
        buyPrice: input.buyPrice,
        quantity: input.quantity,
      });

      return updated;
    } else {
      // Create New
      const [newItem] = await db.insert(products).values({
        name: input.name,
        company: input.company,
        productId: input.productId,
        uniqueId: uniqueId,
        totalQuantity: input.quantity,
        averageBuyPrice: input.buyPrice,
      }).returning();

      // Record Purchase
      await db.insert(purchases).values({
        productId: newItem.id,
        buyPrice: input.buyPrice,
        quantity: input.quantity,
      });

      return newItem;
    }
  }

  async createSale(input: SaleTransactionRequest): Promise<{ sale: Sale, product: Product }> {
    const product = await this.getProductByIdentifier(input.identifier);
    if (!product) {
      throw new Error("Product not found");
    }

    if (product.totalQuantity < input.quantity) {
      throw new Error(`Insufficient stock. Available: ${product.totalQuantity}`);
    }

    const profitPerUnit = input.sellingPrice - product.averageBuyPrice;
    const totalProfit = profitPerUnit * input.quantity;

    // Deduct stock
    const [updatedProduct] = await db.update(products)
      .set({
        totalQuantity: product.totalQuantity - input.quantity,
      })
      .where(eq(products.id, product.id))
      .returning();

    // Record Sale
    const [sale] = await db.insert(sales).values({
      productId: product.id,
      sellingPrice: input.sellingPrice,
      quantity: input.quantity,
      profitPerUnit: profitPerUnit,
      totalProfit: totalProfit,
    }).returning();

    return { sale, product: updatedProduct };
  }

  async getProfitStats(): Promise<{
    currentMonthProfit: number;
    yearlyProfit: number;
    monthlyData: { name: string; profit: number }[];
  }> {
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get all sales for the year
    const yearlySales = await db.select().from(sales)
      .where(gte(sales.date, startOfYear));

    let currentMonthProfit = 0;
    let yearlyProfit = 0;
    const monthlyMap = new Map<string, number>();

    // Initialize all months
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    months.forEach(m => monthlyMap.set(m, 0));

    yearlySales.forEach(sale => {
      yearlyProfit += sale.totalProfit;
      
      const saleDate = new Date(sale.date);
      if (saleDate >= startOfMonth) {
        currentMonthProfit += sale.totalProfit;
      }

      const monthName = months[saleDate.getMonth()];
      monthlyMap.set(monthName, (monthlyMap.get(monthName) || 0) + sale.totalProfit);
    });

    const monthlyData = months.map(m => ({
      name: m,
      profit: monthlyMap.get(m) || 0
    }));

    return {
      currentMonthProfit,
      yearlyProfit,
      monthlyData
    };
  }

  async getInventoryStats(): Promise<{
    totalValue: number;
    products: (Product & { inventoryValue: number })[];
  }> {
    const allProducts = await this.getAllProducts();
    
    let totalValue = 0;
    const productsWithValue = allProducts.map(p => {
      const value = p.averageBuyPrice * p.totalQuantity;
      totalValue += value;
      return { ...p, inventoryValue: value };
    });

    return {
      totalValue,
      products: productsWithValue
    };
  }
}

export const storage = new DatabaseStorage();
