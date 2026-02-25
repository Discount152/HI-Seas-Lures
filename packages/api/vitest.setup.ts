/**
 * Load .dev.vars into process.env before tests (if file exists).
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

const devVarsPath = resolve(process.cwd(), ".dev.vars");
if (existsSync(devVarsPath)) {
  const content = readFileSync(devVarsPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const eq = trimmed.indexOf("=");
      if (eq > 0) {
        const key = trimmed.slice(0, eq).trim();
        const value = trimmed.slice(eq + 1).trim();
        if (key && !process.env[key]) {
          process.env[key] = value;
        }
      }
    }
  }
}
