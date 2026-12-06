import { readdirSync, readFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

/** Group code → rules file. Order defines the index order. */
export const GROUPS: Record<string, string> = {
  bnd: "boundaries.md",
  uc: "use-cases.md",
  sta: "state.md",
  nam: "naming.md",
  rel: "reliability.md",
  txt: "texts.md",
  db: "data.md",
  doc: "docs.md",
  tst: "testing.md",
  ver: "releases.md",
};

export const STATUSES = ["proposed", "draft", "stable", "deprecated"] as const;
export const PROFILES = ["web", "service", "lib"] as const;

const ID_RE = /^arch-([a-z]+)-(\d{2})$/;
const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const FIELD_RE = /^\*\*(Status|Applies to|Enforced by|Since):\*\*\s*(.*)$/;
const HEADING_RE = /^##\s+(arch-[a-z]+-\d{2})\s+—\s+(.+)$/;
/** Any `## arch-…` line is meant to be a rule heading, even when it is malformed. */
const RULE_HEADING_RE = /^##\s+arch-/;

export interface Rule {
  id: string;
  title: string;
  group: string;
  /** path relative to the repo root, for the index */
  file: string;
  fields: Record<string, string>;
  body: string;
}

export interface ParseResult {
  rules: Rule[];
  errors: string[];
}

function sectionBody(lines: string[]): string {
  return lines.join("\n").trim();
}

export function parseRulesFile(absPath: string, repoRoot: string): ParseResult {
  const content = readFileSync(absPath, "utf8");
  const file = relative(repoRoot, absPath).split("\\").join("/");
  const lines = content.split("\n");
  const rules: Rule[] = [];
  const errors: string[] = [];
  const group = basename(absPath, ".md");

  let current: { id: string; title: string; lines: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    const fields: Record<string, string> = {};
    for (const line of current.lines) {
      const match = FIELD_RE.exec(line);
      if (match) fields[match[1]] = match[2].trim();
    }
    const body = sectionBody(current.lines.filter((line) => !FIELD_RE.test(line)));
    rules.push({ id: current.id, title: current.title, group, file, fields, body });
    current = null;
  };

  lines.forEach((line, index) => {
    const heading = HEADING_RE.exec(line);
    if (heading) {
      flush();
      current = { id: heading[1], title: heading[2].trim(), lines: [] };
      return;
    }
    if (RULE_HEADING_RE.test(line)) {
      // A malformed heading used to disappear silently, taking the rule out of the index.
      errors.push(
        `${file}:${index + 1}: заголовок не по формату \`## arch-<group>-<nn> — Название\` — "${line.trim()}"`,
      );
      flush();
      return;
    }
    if (current) {
      if (/^##\s+/.test(line)) {
        flush();
        return;
      }
      current.lines.push(line);
    }
  });
  flush();

  return { rules, errors };
}

export function loadRules(rulesDir: string, repoRoot: string): ParseResult {
  const parsed = readdirSync(rulesDir)
    .filter((name) => name.endsWith(".md") && name !== "index.md" && !name.startsWith("_"))
    .sort()
    .map((name) => parseRulesFile(join(rulesDir, name), repoRoot));

  return {
    rules: parsed.flatMap((result) => result.rules),
    errors: parsed.flatMap((result) => result.errors),
  };
}

export function validateRules(rules: Rule[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  const groupByFile = new Map(Object.entries(GROUPS).map(([code, file]) => [file.replace(/\.md$/, ""), code]));

  for (const rule of rules) {
    const expectedGroup = groupByFile.get(rule.group);
    if (!expectedGroup) {
      errors.push(`${rule.file}: неизвестная группа правил (${rule.group}.md)`);
      continue;
    }

    const idMatch = ID_RE.exec(rule.id);
    if (!idMatch) {
      errors.push(`${rule.file}: id "${rule.id}" не по формату arch-<group>-<nn>`);
    } else if (idMatch[1] !== expectedGroup) {
      errors.push(`${rule.file}: id "${rule.id}" не совпадает с группой файла (${expectedGroup})`);
    }

    if (seen.has(rule.id)) errors.push(`${rule.file}: id "${rule.id}" повторяется`);
    seen.add(rule.id);

    if (!rule.title) errors.push(`${rule.file}: ${rule.id} — пустое название`);

    for (const field of ["Status", "Applies to", "Enforced by", "Since"]) {
      if (!rule.fields[field]) errors.push(`${rule.file}: ${rule.id} — нет поля **${field}:**`);
    }

    const status = rule.fields["Status"];
    if (status && !(STATUSES as readonly string[]).includes(status)) {
      errors.push(`${rule.file}: ${rule.id} — неизвестный статус "${status}"`);
    }

    const applies = rule.fields["Applies to"];
    if (applies) {
      const values = applies.split(",").map((value) => value.trim()).filter(Boolean);
      if (values.length === 0) {
        errors.push(`${rule.file}: ${rule.id} — пустое поле **Applies to:**`);
      }
      for (const value of values) {
        if (value !== "all" && !(PROFILES as readonly string[]).includes(value)) {
          errors.push(`${rule.file}: ${rule.id} — неизвестный профиль "${value}"`);
        }
      }
      if (values.includes("all") && values.length > 1) {
        errors.push(`${rule.file}: ${rule.id} — "all" не сочетается с другими профилями`);
      }
    }

    const since = rule.fields["Since"];
    if (since && since !== "—" && !SEMVER_RE.test(since)) {
      errors.push(`${rule.file}: ${rule.id} — **Since:** ожидается версия или "—", получено "${since}"`);
    }

    if (rule.body.length < 20) {
      errors.push(`${rule.file}: ${rule.id} — нет текста правила`);
    }
  }

  return errors;
}

export function renderIndexBlock(rules: Rule[]): string {
  const start = "<!-- rules:start -->";
  const end = "<!-- rules:end -->";
  if (rules.length === 0) return `${start}\n${end}`;

  const groupOrder = new Map(Object.keys(GROUPS).map((code, index) => [code, index]));
  const sorted = [...rules].sort((a, b) => {
    const groupDiff = (groupOrder.get(groupOf(a)) ?? 99) - (groupOrder.get(groupOf(b)) ?? 99);
    return groupDiff !== 0 ? groupDiff : a.id.localeCompare(b.id);
  });

  const rows = sorted.map(
    (rule) =>
      `| ${rule.id} | ${rule.title.replace(/\|/g, "\\|")} | ${rule.fields["Status"]} | ` +
      `${rule.fields["Applies to"]} | [${rule.group}.md](${rule.group}.md) |`,
  );

  return [
    start,
    "<!-- generated by `bun run rules:index`; edit rules, not this table -->",
    "| ID | Правило | Статус | Профили | Файл |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    end,
  ].join("\n");
}

function groupOf(rule: Rule): string {
  const match = ID_RE.exec(rule.id);
  return match ? match[1] : "";
}
