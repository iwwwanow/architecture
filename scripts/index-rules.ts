import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadRules, renderIndexBlock } from "./lib/rules";

const ROOT = resolve(import.meta.dir, "..");
const RULES_DIR = join(ROOT, "docs/rules");
const INDEX_FILE = join(RULES_DIR, "index.md");

const { rules, errors } = loadRules(RULES_DIR, ROOT);
if (errors.length > 0) {
  console.error(`rules:index — ${errors.length} ошибок в правилах, индекс не тронут`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const block = renderIndexBlock(rules);
const current = readFileSync(INDEX_FILE, "utf8");

if (!/<!-- rules:start -->[\s\S]*?<!-- rules:end -->/.test(current)) {
  console.error("docs/rules/index.md: нет маркеров <!-- rules:start --> / <!-- rules:end -->");
  process.exit(1);
}

writeFileSync(INDEX_FILE, current.replace(/<!-- rules:start -->[\s\S]*?<!-- rules:end -->/, block));
console.log(`rules:index — ${rules.length} правил`);
