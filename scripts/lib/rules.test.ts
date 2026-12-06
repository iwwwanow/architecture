import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseRulesFile, validateRules, type ParseResult } from "./rules";

/** Runs `parseRulesFile` on `content` placed in a throwaway `docs/rules/boundaries.md`. */
function parse(content: string, fileName = "boundaries.md"): ParseResult {
  const root = mkdtempSync(join(tmpdir(), "arch-rules-"));
  try {
    const rulesDir = join(root, "docs/rules");
    mkdirSync(rulesDir, { recursive: true });
    const file = join(rulesDir, fileName);
    writeFileSync(file, content);
    return parseRulesFile(file, root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const FIELDS = `**Status:** draft
**Applies to:** web
**Enforced by:** review
**Since:** 1.0.0
`;

const TEXT = "Правило — одно-два предложения, их достаточно, чтобы пройти проверку текста.";

function rule(id: string, title = "Название правила"): string {
  return `## ${id} — ${title}\n\n${FIELDS}\n${TEXT}\n`;
}

describe("C-1: заголовок правила", () => {
  test("правильный заголовок разбирается без ошибок", () => {
    const { rules, errors } = parse(rule("arch-bnd-01"));

    expect(errors).toEqual([]);
    expect(rules).toHaveLength(1);
    expect(rules[0].id).toBe("arch-bnd-01");
    expect(rules[0].title).toBe("Название правила");
  });

  test("номер не из двух цифр — ошибка с путём и номером строки", () => {
    const { rules, errors } = parse(`# Границы\n\n## arch-bnd-1 — Один разряд\n\n${FIELDS}`);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("docs/rules/boundaries.md:3");
    expect(rules).toEqual([]);
  });

  test("дефис вместо длинного тире — ошибка", () => {
    const { errors } = parse(`## arch-bnd-01 - Дефис вместо тире\n\n${FIELDS}\n${TEXT}\n`);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("docs/rules/boundaries.md:1");
  });

  test("заголовок без названия — ошибка", () => {
    const { errors } = parse(`## arch-bnd-01 —\n\n${FIELDS}\n${TEXT}\n`);

    expect(errors).toHaveLength(1);
  });

  test("битый заголовок не съедает предыдущее правило", () => {
    const { rules, errors } = parse(`${rule("arch-bnd-01")}\n## arch-bnd-c — Не номер\n`);

    expect(errors).toHaveLength(1);
    expect(rules.map((entry) => entry.id)).toEqual(["arch-bnd-01"]);
  });
});

test("валидатор принимает правило из фикстуры", () => {
  const { rules } = parse(rule("arch-bnd-01"));
  expect(validateRules(rules)).toEqual([]);
});
