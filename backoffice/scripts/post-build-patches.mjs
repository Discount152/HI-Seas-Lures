/**
 * Post-build patches for OpenNext Cloudflare output.
 *
 * Patches getMiddlewareManifest() to return an empty manifest instead of
 * calling require() on a file that doesn't exist in the Workers environment.
 */
import { readFileSync, writeFileSync, existsSync } from "fs";

let totalPatches = 0;

const handlerTarget =
  ".open-next/server-functions/default/backoffice/handler.mjs";

if (existsSync(handlerTarget)) {
  let code = readFileSync(handlerTarget, "utf-8");

  const oldPattern =
    "getMiddlewareManifest(){return this.minimalMode?null:require(this.middlewareManifestPath)}";
  const newPattern =
    'getMiddlewareManifest(){return{sortedMiddleware:[],middleware:{},functions:{}}}';

  if (code.includes(oldPattern)) {
    code = code.replaceAll(oldPattern, newPattern);
    writeFileSync(handlerTarget, code, "utf-8");
    console.log("[patch] Patched getMiddlewareManifest() to return empty manifest.");
    totalPatches++;
  } else {
    console.log(
      "[patch] getMiddlewareManifest pattern not found — may already be patched or changed."
    );
  }
} else {
  console.log("[patch] handler.mjs not found, skipping middleware patch.");
}

console.log(`[patch] Done. Applied ${totalPatches} patch(es).`);
