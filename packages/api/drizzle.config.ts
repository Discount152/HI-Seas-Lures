import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/schema/*.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  // Only manage these store tables - never touch Django/auth/bo tables
  tablesFilter: [
    "store_product",
    "store_producttag",
    "store_product_tags",
    "store_productimage",
    "store_productvariant",
    "store_stocklevel",
    "store_order",
    "store_orderitem",
    "store_usernotification",
    "bo_site_image",
  ],
});
