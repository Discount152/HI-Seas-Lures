/**
 * Post-build patches for OpenNext Cloudflare output.
 *
 * 1. Stubs .wasm?module imports that break Wrangler on Windows.
 * 2. Patches getMiddlewareManifest() to return null instead of calling
 *    require() on a file that doesn't exist in the Workers environment.
 */
import { readFileSync, writeFileSync, existsSync } from "fs";

let totalPatches = 0;

// --- Patch 1: Stub .wasm?module imports ---
const wasmTarget =
  ".open-next/server-functions/default/storefront/node_modules/next/dist/compiled/@vercel/og/index.edge.js";

if (existsSync(wasmTarget)) {
  let code = readFileSync(wasmTarget, "utf-8");
  const wasmMatches = code.match(
    /import\s+\w+\s+from\s+["'][^"']*\.wasm\?module["'];?/g
  );
  if (wasmMatches && wasmMatches.length > 0) {
    for (const match of wasmMatches) {
      const varName = match.match(/import\s+(\w+)/)[1];
      code = code.replace(match, `var ${varName} = null;`);
      console.log(`[patch] Stubbed wasm import: ${varName}`);
    }
    writeFileSync(wasmTarget, code, "utf-8");
    totalPatches += wasmMatches.length;
  } else {
    console.log("[patch] No .wasm?module imports found, skipping.");
  }
} else {
  console.log("[patch] @vercel/og bundle not found, skipping wasm patch.");
}

// --- Patch 2: Fix getMiddlewareManifest dynamic require ---
const handlerTarget =
  ".open-next/server-functions/default/storefront/handler.mjs";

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
