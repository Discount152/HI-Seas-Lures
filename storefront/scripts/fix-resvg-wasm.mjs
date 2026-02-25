/**
 * Patches all .wasm?module imports in @vercel/og that break Wrangler on Windows.
 * The ?module query string in import paths is invalid on Windows filesystems.
 * Since this project doesn't use @vercel/og, we stub all wasm imports with null.
 */
import { readFileSync, writeFileSync, existsSync } from "fs";

const target = ".open-next/server-functions/default/storefront/node_modules/next/dist/compiled/@vercel/og/index.edge.js";

if (!existsSync(target)) {
  console.log("[fix-wasm] File not found, skipping:", target);
  process.exit(0);
}

let code = readFileSync(target, "utf-8");
const matches = code.match(/import\s+\w+\s+from\s+["'][^"']*\.wasm\?module["'];?/g);

if (!matches || matches.length === 0) {
  console.log("[fix-wasm] No .wasm?module imports found, nothing to patch.");
  process.exit(0);
}

for (const match of matches) {
  const varName = match.match(/import\s+(\w+)/)[1];
  code = code.replace(match, `var ${varName} = null;`);
  console.log(`[fix-wasm] Stubbed: ${varName}`);
}

writeFileSync(target, code, "utf-8");
console.log(`[fix-wasm] Patched ${matches.length} .wasm?module import(s).`);
