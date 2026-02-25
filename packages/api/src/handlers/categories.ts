/**
 * GET /api/categories - List categories
 */
import type { Context } from "hono";
import { CATEGORIES } from "../data/categories";

export async function getCategories(c: Context) {
  return c.json({ categories: CATEGORIES });
}
