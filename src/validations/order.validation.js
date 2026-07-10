import { z } from 'zod';

// ─── Place Order ─────────────────────────────────────

export const placeOrderSchema = z.object({
  body: z.object({
    items: z.array(z.object({
      productId: z.string().uuid('Invalid product ID'),
      quantity: z.number().int().min(1, 'Quantity must be at least 1'),
      selectedOptions: z.record(z.any()).optional(),
    })).min(1, 'Order must contain at least one item'),
    paymentMethod: z.enum(['points', 'stripe']).default('points'),
    // Inline shipping address
    shippingName: z.string().min(1, 'Shipping name is required').max(100).optional(),
    shippingLine1: z.string().min(1).max(200).optional(),
    shippingLine2: z.string().max(200).optional(),
    shippingCity: z.string().min(1).max(100).optional(),
    shippingState: z.string().min(1).max(100).optional(),
    shippingZip: z.string().min(1).max(20).optional(),
    shippingPhone: z.string().max(20).optional(),
    notes: z.string().max(500).optional(),
  }),
});

// ─── Cancel Order ────────────────────────────────────

export const cancelOrderSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid order ID'),
  }),
  body: z.object({
    cancelReason: z.string().min(1, 'Cancel reason is required').max(500),
  }),
});

// ─── Order ID Param ──────────────────────────────────

export const orderIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid order ID'),
  }),
});

// ─── Admin: Update Order Status ──────────────────────

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid order ID'),
  }),
  body: z.object({
    status: z.enum(['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']),
    adminNotes: z.string().max(500).optional(),
    trackingNumber: z.string().max(100).optional(),
  }),
});

// ─── List Orders Query ───────────────────────────────

export const listOrdersQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']).optional(),
  }),
});
