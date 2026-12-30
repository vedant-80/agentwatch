import { z } from "zod";

export * from "./runner.ts";

const envelope = { version: z.literal(1), runId: z.uuid() };

export const messageSchema = z.discriminatedUnion("stream", [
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
]);

export type StoreMessage = z.infer<typeof messageSchema>;
