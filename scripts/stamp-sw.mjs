import fs from "node:fs";
import path from "node:path";

const swPath = path.resolve(process.cwd(), "out", "sw.js");

if (!fs.existsSync(swPath)) {
  console.warn("[stamp-sw] out/sw.js not found, skipping.");
  process.exit(0);
}

const buildId = Date.now().toString(36);
const original = fs.readFileSync(swPath, "utf8");

if (!original.includes("__BUILD_ID__")) {
  console.warn("[stamp-sw] Placeholder __BUILD_ID__ not found in out/sw.js.");
  process.exit(0);
}

const stamped = original.replaceAll("__BUILD_ID__", buildId);
fs.writeFileSync(swPath, stamped, "utf8");
console.log(`[stamp-sw] Stamped out/sw.js with build ID: ${buildId}`);
