// Fails the build when SITE_LIVE=true and unfinished copy markers remain.
// Otherwise it only reports. Runs as "prebuild" (npm run build) or: npm run check:content
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const MARKER = /\[(?:YOUR INPUT|VERIFY)[^\]\n"]*\]/g;
const SKIP_DIRS = new Set(["node_modules", ".next", ".git", "docs", "scripts", "kit", "public", ".data"]);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!SKIP_DIRS.has(name)) yield* walk(p);
    } else if (/\.(tsx?|mdx?)$/.test(name)) yield p;
  }
}

const found = [];
for (const dir of ["lib", "components", "app"]) {
  for (const file of walk(join(root, dir))) {
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, i) => {
        const t = line.trim();
        if (t.startsWith("//") || t.startsWith("/*") || t.startsWith("*")) return;
        const code = line.replace(/\s\/\/\s.*$/, "");
        for (const m of code.matchAll(MARKER)) found.push(`${relative(root, file)}:${i + 1}  ${m[0]}`);
      });
  }
}

const live = process.env.SITE_LIVE === "true";
if (!found.length) {
  console.log("check-content: no unfinished markers.");
} else if (live) {
  console.error(`check-content: ${found.length} unfinished marker(s) with SITE_LIVE=true:\n` + found.map((f) => "  " + f).join("\n"));
  process.exit(1);
} else {
  console.warn(`check-content: ${found.length} unfinished marker(s) (allowed while SITE_LIVE is not "true"). Run "npm run check:content" to list them.`);
  if (process.argv.includes("--list")) console.warn(found.map((f) => "  " + f).join("\n"));
}
