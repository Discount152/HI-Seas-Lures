/**
 * Stripe webhook - payment_intent.succeeded, payment_intent.payment_failed
 * Requires raw body for signature verification.
 */
import type { Context } from "hono";
import { eq, and } from "drizzle-orm";
import Stripe from "stripe";
import { getDb } from "../db";
import { order, orderItem, stockLevel } from "../schema/store";
import type { Env } from "../env";

export async function postStripeWebhook(c: Context<{ Bindings: Env }>) {
  const webhookSecret = c.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) return c.text("Webhook secret not configured", 500);

  const rawBody = await c.req.text();
  const sigHeader = c.req.header("Stripe-Signature") ?? "";

  let event: Stripe.Event;
  try {
    const stripe = new Stripe(c.env.STRIPE_SECRET_KEY ?? "");
    event = stripe.webhooks.constructEvent(rawBody, sigHeader, webhookSecret);
  } catch (err: any) {
    return c.text(`Invalid signature: ${err?.message ?? "unknown"}`, 400);
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object as Stripe.PaymentIntent;
    const orderId = pi.metadata?.order_id;
    if (orderId) {
      const db = getDb(c.env.DATABASE_URL);
      const [ord] = await db
        .select()
        .from(order)
        .where(eq(order.id, parseInt(orderId, 10)))
        .limit(1);

      if (ord && ord.status === "pending") {
        await db.update(order).set({ status: "paid" }).where(eq(order.id, ord.id));

        const items = await db.select().from(orderItem).where(eq(orderItem.orderId, ord.id));
        for (const item of items) {
          const [level] = await db
            .select()
            .from(stockLevel)
            .where(and(eq(stockLevel.productId, item.productId), eq(stockLevel.locationId, "main")))
            .limit(1);

          if (level) {
            await db
              .update(stockLevel)
              .set({ quantity: Math.max(0, (level.quantity ?? 0) - item.quantity) })
              .where(eq(stockLevel.id, level.id));
          }
        }
      }
    }
  } else if (event.type === "payment_intent.payment_failed") {
    const pi = event.data.object as Stripe.PaymentIntent;
    const orderId = pi.metadata?.order_id;
    if (orderId) {
      const db = getDb(c.env.DATABASE_URL);
      await db
        .update(order)
        .set({ status: "failed" })
        .where(eq(order.id, parseInt(orderId, 10)));
    }
  }

  return c.text("OK", 200);
}
