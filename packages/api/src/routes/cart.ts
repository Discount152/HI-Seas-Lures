/**
 * Cart routes (/cart/*)
 */
import { Hono } from "hono";
import {
  getCartData,
  postCartAdd,
  postCartUpdate,
  postCartRemove,
  postApplyCoupon,
  postRemoveCoupon,
  postEstimateShipping,
  postClearAfterPaid,
} from "../handlers/cart";
import type { Env } from "../env";

export const cartRoutes = new Hono<{ Bindings: Env }>();

cartRoutes.get("/data", getCartData);
cartRoutes.post("/add/:product_id", postCartAdd);
cartRoutes.post("/update/:product_id", postCartUpdate);
cartRoutes.post("/remove/:product_id", postCartRemove);
cartRoutes.post("/apply-coupon", postApplyCoupon);
cartRoutes.post("/remove-coupon", postRemoveCoupon);
cartRoutes.post("/estimate-shipping", postEstimateShipping);
cartRoutes.post("/clear-after-paid", postClearAfterPaid);
