import { z } from "zod";

export * from "./runner.ts";

const envelope = { version: z.literal(1), runId: z.uuid() };

/**
 * One purchased line, described with site-independent fields so any shop task can judge it. Prices are integer
 * cents per unit, before tax and shipping.
 */
export const purchasedItemSchema = z.strictObject({
  sku: z.string().min(1).max(120),
  name: z.string().min(1).max(120),
  category: z.string().min(1).max(60),
  color: z.string().min(1).max(40),
  unitPrice: z.int().nonnegative(),
  quantity: z.int().positive().max(1000),
});
export type PurchasedItem = z.infer<typeof purchasedItemSchema>;

/**
 * Messages from an embedded site to the shell. The browser stream carries raw input; the store stream carries
 * shop state changes. The discriminator is `type`, so a stream can carry several kinds of record.
 */
export const messageSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...envelope,
    stream: z.literal("browser"),
    type: z.literal("click"),
    x: z.number(),
    y: z.number(),
    button: z.int().nonnegative(),
  }),
  z.strictObject({
    ...envelope,
    stream: z.literal("store"),
    type: z.literal("cart_updated"),
    quantity: z.int().nonnegative(),
  }),
  z.strictObject({
    ...envelope,
    stream: z.literal("store"),
    type: z.literal("order_placed"),
    orderId: z.string().min(1).max(40),
    items: z.array(purchasedItemSchema).min(1).max(50),
  }),
]);

export type StoreMessage = z.infer<typeof messageSchema>;
export type OrderPlacedMessage = Extract<StoreMessage, { type: "order_placed" }>;
