import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { renderIndexBlock, loadProfiles, loadRules, validateProfiles, validateRules } from "./lib/rules";

const ROOT = resolve(import.meta.dir, "..");
const RULES_DIR = join(ROOT, "docs/rules");
const PROFILES_DIR = join(ROOT, "docs/profiles");
const INDEX_FILE = join(RULES_DIR, "index.md");

const errors: string[] = [];

const { rules, errors: parseErrors } = loadRules(RULES_DIR, ROOT);
const profiles = loadProfiles(PROFILES_DIR, ROOT);
errors.push(...parseErrors, ...validateRules(rules), ...validateProfiles(rules, profiles));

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

/**
 * Marks lines that are code: fenced blocks (a fence closes only on the same character and length)
 * and indented blocks (four spaces or a tab), where `[text](target)` is a sample, not a link.
 */
function codeLines(lines: string[]): boolean[] {
  const flags: boolean[] = [];
  let fence: { char: string; length: number } | null = null;
  let indented = false;

  lines.forEach((line, index) => {
    if (fence) {
      flags[index] = true;
      const close = /^\s*(`{3,}|~{3,})\s*$/.exec(line);
      if (close && close[1][0] === fence.char && close[1].length >= fence.length) fence = null;
      return;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], length: open[1].length };
      flags[index] = true;
      indented = false;
      return;
    }
    if (/^( {4}|\t)/.test(line)) {
      flags[index] = true;
      indented = true;
      return;
    }
    // A blank line does not end an indented block; the next unindented line does.
    if (line.trim() === "") {
      flags[index] = indented;
      return;
    }
    indented = false;
  });

  return flags;
}

for (const file of markdownFiles(ROOT)) {
  const lines = readFileSync(file, "utf8").split("\n");
  const code = codeLines(lines);
  lines.forEach((line, index) => {
    if (code[index]) return;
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
