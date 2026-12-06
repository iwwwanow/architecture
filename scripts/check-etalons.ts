import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { loadRules } from "./lib/rules";

const ROOT = resolve(import.meta.dir, "..");
const RULES_DIR = join(ROOT, "docs/rules");
const PROFILES_DIR = join(ROOT, "docs/profiles");

/**
 * Etalon projects: the prefix used in rule texts → local checkout.
 * A new etalon project is registered here; an unknown project-like prefix is an error.
 * Local only: CI has no neighbouring repositories, so `bun run check` does not cover this.
 */
const PROJECTS: Record<string, string> = {
  "xtc-toaster": join(homedir(), "Projects/iwwwanow_xtc-toaster"),
  kanalveschaniya: join(homedir(), "Projects/iwwwanow_kanalveschaniya"),
  iwwwanow_architecture: ROOT,
};

/** First segments that name a layer or a repo-internal directory, not a project. */
const RELATIVE_ROOTS = new Set([
  "src",
  "packages",
  "tests",
  "docs",
  "scripts",
  "domain",
  "application",
  "infrastructure",
  "presentation",
  "composition",
  "entrypoints",
  "use-cases",
  "localization",
]);

/** `xtc-toaster/...` — a project prefix is kebab-case; `packages/...` in prose is not a project. */
const PROJECT_PREFIX_RE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
const GLOB_RE = /[*?[\]{}]/;

const errors: string[] = [];
const { rules, errors: parseErrors } = loadRules(RULES_DIR, ROOT);
errors.push(...parseErrors);

/** Expected branch per project, from the profile that names it: `(ветка `refactor/architecture`)`. */
function expectedBranches(): Record<string, string> {
  const branches: Record<string, string> = {};
  for (const name of readdirSync(PROFILES_DIR).filter((entry) => entry.endsWith(".md"))) {
    const lines = readFileSync(join(PROFILES_DIR, name), "utf8").split("\n");
    for (const line of lines) {
      const project = Object.keys(PROJECTS).find((prefix) => line.includes(`\`${prefix}\``));
      const branch = /ветка\s+`([^`]+)`/.exec(line)?.[1];
      if (project && branch) branches[project] = branch;
    }
  }
  return branches;
}

const branches = expectedBranches();
const seen = new Set<string>();
const checked: string[] = [];

for (const rule of rules) {
  for (const match of rule.body.matchAll(/`([^`\n]+)`/g)) {
    const token = match[1].trim().replace(/[.,;:]+$/, "");
    // Only concrete paths count: prose in backticks, abbreviations, globs and bare names are skipped.
    if (/\s/.test(token) || token.includes("...") || GLOB_RE.test(token) || !token.includes("/")) {
      continue;
    }

    const [prefix, ...rest] = token.replace(/\/+$/, "").split("/");
    const suffix = rest.join("/");
    const project = PROJECTS[prefix];

    if (project) {
      const target = join(project, suffix);
      if (!existsSync(target)) {
        const branch = branches[prefix];
        const where = existsSync(project)
          ? `нет пути эталона ${token}`
          : `нет локального checkout ${prefix} (${project})`;
        errors.push(`${rule.file}: ${rule.id} — ${where}${branch ? `, ожидается ветка ${branch}` : ""}`);
      }
      if (!seen.has(token)) checked.push(token);
      seen.add(token);
      continue;
    }

    if (RELATIVE_ROOTS.has(prefix) || !PROJECT_PREFIX_RE.test(prefix)) continue;
    // `import-x/no-internal-modules` is a plugin rule, not a path: a project path continues with src/…
    if (!RELATIVE_ROOTS.has(rest[0])) continue;
    errors.push(
      `${rule.file}: ${rule.id} — неизвестный проект "${prefix}" в пути ${token}: ` +
        `зарегистрировать в scripts/check-etalons.ts`,
    );
  }
}

// The same broken path can be cited by several rules: report it once.
const unique = [...new Set(errors)];
if (unique.length > 0) {
  console.error(`etalons check: ${unique.length} ошибок (локальная проверка)`);
  for (const error of unique) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`etalons check: ok (${checked.length} путей, ${Object.keys(PROJECTS).length} проекта)`);
