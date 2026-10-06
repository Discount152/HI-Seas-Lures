#!/usr/bin/env node
/**
 * Port backoffice/src → storefront/src/bo + storefront/src/app/bo
 * Single-milestone BO migration helper.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BO_SRC = path.join(ROOT, "backoffice", "src");
const BO_LIB = path.join(ROOT, "storefront", "src", "bo", "lib");
const BO_COMP = path.join(ROOT, "storefront", "src", "bo", "components");
const BO_APP = path.join(ROOT, "storefront", "src", "app", "bo");

const SKIP_LIB = new Set(["api.ts", "urls.ts", "routes.ts"]);

const ROUTE_SEGMENTS = [
  "dashboard",
  "orders",
  "products",
  "inventory",
  "customers",
  "marketing",
  "discounts",
  "finance",
  "marketplaces",
  "documents",
  "analytics",
  "content",
  "settings",
  "bank",
  "tax",
  "payroll",
  "deductions",
  "purchases",
  "change-password",
  "login",
  "logout",
  "auto-login",
];

function transformImports(content) {
  return content
    .replace(/@\/components\/bo\//g, "@/bo/components/")
    .replace(/@\/components\/ui\//g, "@/bo/ui/")
    .replace(/@\/lib\//g, "@/bo/lib/")
    .replace(/@\/hooks\//g, "@/bo/hooks/")
    .replace(/@\/contexts\//g, "@/bo/contexts/");
}

function transformRoutes(content) {
  let out = content;
  for (const seg of ROUTE_SEGMENTS) {
    const reList = [
      [new RegExp(`href="/(?!bo/)(${seg}(?:/[^"\\s]*)?)`, "g"), 'href="/bo/$1'],
      [new RegExp(`redirect\\("/(?!bo/)(${seg}(?:/[^"\\s]*)?)`, "g"), 'redirect("/bo/$1'],
      [new RegExp(`router\\.replace\\("/(?!bo/)(${seg}(?:/[^"\\s]*)?)`, "g"), 'router.replace("/bo/$1'],
      [new RegExp(`router\\.push\\("/(?!bo/)(${seg}(?:/[^"\\s]*)?)`, "g"), 'router.push("/bo/$1'],
      [new RegExp(`router\\.push\\(\`/(?!bo/)(${seg})`, "g"), "router.push(`/bo/$1"],
      [new RegExp(`\`/(?!bo/)(${seg}(?:/[^\`$]*)?)`, "g"), "`/bo/$1"],
    ];
    for (const [re, rep] of reList) {
      out = out.replace(re, rep);
    }
  }
  // Fix double prefix accidents
  out = out.replace(/\/bo\/bo\//g, "/bo/");
  return out;
}

function transformFile(content) {
  return transformRoutes(transformImports(content));
}

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function copyLibFiles() {
  const srcDir = path.join(BO_SRC, "lib");
  let count = 0;
  for (const name of fs.readdirSync(srcDir)) {
    if (!name.endsWith(".ts") && !name.endsWith(".tsx")) continue;
    if (SKIP_LIB.has(name)) continue;
    const src = path.join(srcDir, name);
    const dest = path.join(BO_LIB, name);
    const content = transformFile(fs.readFileSync(src, "utf8"));
    ensureDir(dest);
    fs.writeFileSync(dest, content);
    count++;
  }
  console.log(`Lib files ported: ${count}`);
}

function copyComponentFiles() {
  const srcDir = path.join(BO_SRC, "components", "bo");
  let count = 0;
  for (const name of fs.readdirSync(srcDir)) {
    if (!name.endsWith(".ts") && !name.endsWith(".tsx")) continue;
    const src = path.join(srcDir, name);
    const dest = path.join(BO_COMP, name);
    const content = transformFile(fs.readFileSync(src, "utf8"));
    ensureDir(dest);
    fs.writeFileSync(dest, content);
    count++;
  }
  console.log(`Component files ported: ${count}`);
}

function walkPages(dir, relParts = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === "(bo)") {
        walkPages(full, [...relParts, "(secure)"]);
      } else if (ent.name === "(public)") {
        walkPages(full, [...relParts, "(auth)"]);
      } else if (ent.name === "app") {
        walkPages(full, relParts);
      } else {
        walkPages(full, [...relParts, ent.name]);
      }
      continue;
    }
    if (ent.name !== "page.tsx" && ent.name !== "layout.tsx" && ent.name !== "not-found.tsx") {
      continue;
    }
    const destRel = path.join(...relParts, ent.name);
    const dest = path.join(BO_APP, destRel);
    const content = transformFile(fs.readFileSync(full, "utf8"));
    ensureDir(dest);
    fs.writeFileSync(dest, content);
    console.log(`  ${path.join(...relParts, ent.name)}`);
  }
}

function portHooks() {
  const skip = new Set(["useAuth.tsx"]);
  const srcDir = path.join(BO_SRC, "hooks");
  const destDir = path.join(ROOT, "storefront", "src", "bo", "hooks");
  for (const name of fs.readdirSync(srcDir)) {
    if (skip.has(name)) continue;
    const content = transformFile(fs.readFileSync(path.join(srcDir, name), "utf8"));
    fs.writeFileSync(path.join(destDir, name), content);
  }
  const ctxSrc = path.join(BO_SRC, "contexts", "CurrencyContext.tsx");
  const ctxDest = path.join(ROOT, "storefront", "src", "bo", "contexts", "CurrencyContext.tsx");
  fs.writeFileSync(ctxDest, transformFile(fs.readFileSync(ctxSrc, "utf8")));
}

function portPages() {
  console.log("Porting app routes:");
  walkPages(path.join(BO_SRC, "app"));
}

function writeRoutes() {
  const src = fs.readFileSync(path.join(BO_SRC, "lib", "routes.ts"), "utf8");
  let content = transformImports(src);
  content = content.replace(/href: "\/([^"]+)"/g, 'href: "/bo/$1"');
  content = content.replace(/href: "\/bo\/bo\//g, 'href: "/bo/');
  content = content.replace(/\(n\.href === "\/finance"/g, '(n.href === "/bo/finance"');
  content = content.replace(/pathname\.startsWith\("\/finance"\)/g, 'pathname.startsWith("/bo/finance")');
  content = content.replace(/\(n\.href === "\/content"/g, '(n.href === "/bo/content"');
  content = content.replace(/pathname\.startsWith\("\/content"\)/g, 'pathname.startsWith("/bo/content")');
  content = content.replace(/href: "\/dashboard"/g, 'href: "/bo/dashboard"');
  content = content.replace(/n\.href === pathname \|\|/g, "n.href === pathname || pathname.startsWith(`${n.href}/`) ||");
  fs.writeFileSync(path.join(BO_LIB, "routes.ts"), content);
  console.log("routes.ts written");
}

copyLibFiles();
copyComponentFiles();
portHooks();
portPages();
writeRoutes();
console.log("Done.");
