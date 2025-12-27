import { z } from 'zod';
import { products, purchaseProductSchema, saleTransactionSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  badRequest: z.object({
    message: z.string(),
  }),
};

export const api = {
  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products',
      responses: {
        200: z.array(z.custom<typeof products.$inferSelect>()),
      },
    },
    // Used for auto-fill
    search: {
      method: 'GET' as const,
      path: '/api/products/search', 
      input: z.object({
        query: z.string()
      }),
      responses: {
        200: z.custom<typeof products.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    // Purchase (Entry) form submission
    purchase: {
      method: 'POST' as const,
      path: '/api/products/purchase',
      input: purchaseProductSchema,
      responses: {
        200: z.custom<typeof products.$inferSelect>(), // 200 because it might update existing
        201: z.custom<typeof products.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  sales: {
    create: {
      method: 'POST' as const,
      path: '/api/sales',
      input: saleTransactionSchema,
      responses: {
        201: z.object({
          message: z.string(),
          totalProfit: z.number(),
          remainingStock: z.number()
        }),
        400: errorSchemas.badRequest,
        404: errorSchemas.notFound,
      },
    },
  },
  dashboard: {
    profit: {
      method: 'GET' as const,
      path: '/api/dashboard/profit',
      responses: {
        200: z.object({
          currentMonthProfit: z.number(),
          yearlyProfit: z.number(),
          monthlyData: z.array(z.object({
            name: z.string(),
            profit: z.number()
          }))
        }),
      },
    },
    inventory: {
      method: 'GET' as const,
      path: '/api/dashboard/inventory',
      responses: {
        200: z.object({
          totalValue: z.number(),
          products: z.array(z.custom<typeof products.$inferSelect & { inventoryValue: number }>())
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
