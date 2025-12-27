import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Products List
  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getAllProducts();
    res.json(products);
  });

  // Product Search
  app.get(api.products.search.path, async (req, res) => {
    try {
      const query = req.query.query as string;
      if (!query) {
        return res.status(400).json({ message: "Query parameter required" });
      }
      const product = await storage.getProductByIdentifier(query);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Purchase / Create Product
  app.post(api.products.purchase.path, async (req, res) => {
    try {
      const input = api.products.purchase.input.parse(req.body);
      const product = await storage.createOrUpdateProduct(input);
      res.status(200).json(product);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // Create Sale
  app.post(api.sales.create.path, async (req, res) => {
    try {
      const input = api.sales.create.input.parse(req.body);
      const result = await storage.createSale(input);
      res.status(201).json({
        message: "Sale recorded successfully",
        totalProfit: result.sale.totalProfit,
        remainingStock: result.product.totalQuantity
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      // Handle business logic errors (insufficient stock, not found)
      const message = err instanceof Error ? err.message : "Unknown error";
      if (message.includes("not found")) {
        return res.status(404).json({ message });
      }
      if (message.includes("Insufficient stock")) {
        return res.status(400).json({ message });
      }
      res.status(500).json({ message });
    }
  });

  // Dashboard - Profit
  app.get(api.dashboard.profit.path, async (req, res) => {
    try {
      const stats = await storage.getProfitStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch profit stats" });
    }
  });

  // Dashboard - Inventory
  app.get(api.dashboard.inventory.path, async (req, res) => {
    try {
      const stats = await storage.getInventoryStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory stats" });
    }
  });

  // Seed Data
  const existing = await storage.getAllProducts();
  if (existing.length === 0) {
    console.log("Seeding database...");
    await storage.createOrUpdateProduct({
        name: "Wireless Headphones",
        company: "Sony",
        productId: "WH-1000XM5",
        uniqueId: "sony-wireless-headphones-wh-1000xm5",
        buyPrice: 25000, // $250.00
        quantity: 10,
        mrp: 350
    });
    await storage.createOrUpdateProduct({
        name: "Mechanical Keyboard",
        company: "Keychron",
        productId: "K2",
        uniqueId: "keychron-mechanical-keyboard-k2",
        buyPrice: 8000, // $80.00
        quantity: 5,
        mrp: 100
    });
    console.log("Seeding complete.");
  }

  return httpServer;
}
