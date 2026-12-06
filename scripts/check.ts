import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { renderIndexBlock, loadRules, validateRules } from "./lib/rules";

const ROOT = resolve(import.meta.dir, "..");
const RULES_DIR = join(ROOT, "docs/rules");
const INDEX_FILE = join(RULES_DIR, "index.md");

const errors: string[] = [];

const { rules, errors: parseErrors } = loadRules(RULES_DIR, ROOT);
errors.push(...parseErrors, ...validateRules(rules));

// The index is generated: a stale index means someone edited rules without running `bun run rules:index`.
const indexMarkers = /<!-- rules:start -->[\s\S]*?<!-- rules:end -->/;
const indexContent = readFileSync(INDEX_FILE, "utf8");
const existing = indexMarkers.exec(indexContent)?.[0];
if (!existing) {
  errors.push("docs/rules/index.md: нет маркеров <!-- rules:start --> / <!-- rules:end -->");
} else if (existing !== renderIndexBlock(rules)) {
  errors.push("docs/rules/index.md: индекс разошёлся с правилами — запустить `bun run rules:index`");
}

// Relative links in docs must point at real files.
function markdownFiles(dir: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules") continue;
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) files.push(...markdownFiles(path));
    else if (name.endsWith(".md")) files.push(path);
  }
  return files;
}

for (const file of markdownFiles(ROOT)) {
  const lines = readFileSync(file, "utf8").split("\n");
  let fenced = false;
  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    const re = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(line))) {
      const target = match[1];
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const withoutAnchor = target.split("#")[0];
      if (!withoutAnchor) continue;
      const resolved = resolve(dirname(file), withoutAnchor);
      if (!existsSync(resolved)) {
        errors.push(`${file}:${index + 1}: ссылка ведёт в никуда — ${target}`);
      }
    }
  });
}

if (errors.length > 0) {
  console.error(`rules check: ${errors.length} ошибок`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`rules check: ok (${rules.length} правил)`);
