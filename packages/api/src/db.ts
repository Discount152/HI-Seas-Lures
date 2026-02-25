/**
 * Drizzle + Neon for Cloudflare Workers
 * Uses neon-http driver (serverless-friendly)
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

export function getDb(connectionUrl: string) {
  const sql = neon(connectionUrl);
  return drizzle(sql);
}
