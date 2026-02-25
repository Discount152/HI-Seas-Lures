/**
 * Checkout routes (/checkout/*)
 */
import { Hono } from "hono";
import {
  postInitPayment,
  postUpdatePayment,
  postValidateAddress,
  postCreateOrder,
} from "../handlers/checkout";
import type { Env } from "../env";

export const checkoutRoutes = new Hono<{ Bindings: Env }>();

checkoutRoutes.post("/init-payment", postInitPayment);
checkoutRoutes.post("/update-payment", postUpdatePayment);
checkoutRoutes.post("/validate-address", postValidateAddress);
checkoutRoutes.post("/create-order", postCreateOrder);
