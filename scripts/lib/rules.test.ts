import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadProfiles, parseRulesFile, validateProfiles, validateRules, type ParseResult } from "./rules";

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

const TEXT = `Правило — одно-два предложения, их достаточно, чтобы пройти проверку текста.

Почему — причина.

Эталон — \`packages/web/src/example.ts\`.

Исключения — нет.`;

interface Overrides {
  status?: string;
  since?: string;
  applies?: string;
  /** extra `**Field:** value` lines, e.g. `Deprecated`/`Replaced by` */
  extra?: string;
}

function rule(id: string, title = "Название правила", overrides: Overrides = {}): string {
  const { status = "draft", since = "1.0.0", applies = "web", extra = "" } = overrides;
  return `## ${id} — ${title}

**Status:** ${status}
**Applies to:** ${applies}
**Enforced by:** review
**Since:** ${since}
${extra}
${TEXT}
`;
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
    const { rules, errors } = parse(`# Границы\n\n## arch-bnd-1 — Один разряд\n`);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("docs/rules/boundaries.md:3");
    expect(rules).toEqual([]);
  });

  test("дефис вместо длинного тире — ошибка", () => {
    const { errors } = parse(`## arch-bnd-01 - Дефис вместо тире\n`);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("docs/rules/boundaries.md:1");
  });

  test("заголовок без названия — ошибка", () => {
    const { errors } = parse(`## arch-bnd-01 —\n`);

    expect(errors).toHaveLength(1);
  });

  test("битый заголовок не съедает предыдущее правило", () => {
    const { rules, errors } = parse(`${rule("arch-bnd-01")}\n## arch-bnd-c — Не номер\n`);

    expect(errors).toHaveLength(1);
    expect(rules.map((entry) => entry.id)).toEqual(["arch-bnd-01"]);
  });
});

describe("C-2: статус и Since согласованы", () => {
  test("proposed с версией — ошибка", () => {
    const { rules } = parse(rule("arch-bnd-01", "Название", { status: "proposed" }));
    const errors = validateRules(rules);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("proposed");
    expect(errors[0]).toContain('"—"');
  });

  test("draft с «—» — ошибка", () => {
    const { rules } = parse(rule("arch-bnd-01", "Название", { since: "—" }));
    const errors = validateRules(rules);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("должна быть версия");
  });

  test("proposed с «—» принимается", () => {
    const { rules } = parse(rule("arch-bnd-01", "Название", { status: "proposed", since: "—" }));

    expect(validateRules(rules)).toEqual([]);
  });
});

describe("C-6: секции действующего правила", () => {
  const raw = (status: string, since: string, body: string) => `## arch-bnd-01 — Название

**Status:** ${status}
**Applies to:** web
**Enforced by:** review
**Since:** ${since}

${body}
`;

  test("draft без «Почему», «Эталон» и «Исключения» — три ошибки", () => {
    const { rules } = parse(raw("draft", "1.0.0", "Только текст правила, без обязательных секций."));
    const errors = validateRules(rules);

    expect(errors).toHaveLength(3);
    expect(errors.join("\n")).toContain("Почему —");
    expect(errors.join("\n")).toContain("Эталон —");
    expect(errors.join("\n")).toContain("Исключения —");
  });

  test("proposed без секций принимается", () => {
    const { rules } = parse(raw("proposed", "—", "Только текст предложения, без обязательных секций."));

    expect(validateRules(rules)).toEqual([]);
  });

  test("«Эталоны —» тоже считается секцией", () => {
    const { rules } = parse(
      raw("draft", "1.0.0", "Текст правила.\n\nПочему — причина.\n\nЭталоны — `src/a.ts`.\n\nИсключения — нет."),
    );

    expect(validateRules(rules)).toEqual([]);
  });
});

describe("C-5: deprecated с причиной и заменой", () => {
  const replacedBy = (id: string) => `**Replaced by:** ${id}`;

  test("без полей Deprecated и Replaced by — две ошибки", () => {
    const { rules } = parse(rule("arch-bnd-01", "Название", { status: "deprecated" }));
    const errors = validateRules(rules);

    expect(errors).toHaveLength(2);
    expect(errors.join("\n")).toContain("**Deprecated:**");
    expect(errors.join("\n")).toContain("**Replaced by:**");
  });

  test("с причиной и существующей заменой принимается", () => {
    const { rules } = parse(
      rule("arch-bnd-01", "Устаревшее", {
        status: "deprecated",
        extra: `**Deprecated:** заменено барьерами\n${replacedBy("arch-bnd-02")}`,
      }) + rule("arch-bnd-02", "Новое"),
    );

    expect(validateRules(rules)).toEqual([]);
  });

  test("замена на несуществующее правило — ошибка", () => {
    const { rules } = parse(
      rule("arch-bnd-01", "Устаревшее", {
        status: "deprecated",
        extra: `**Deprecated:** причина\n${replacedBy("arch-bnd-99")}`,
      }),
    );
    const errors = validateRules(rules);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("несуществующее");
  });

  test("замена на само правило — ошибка", () => {
    const { rules } = parse(
      rule("arch-bnd-01", "Устаревшее", {
        status: "deprecated",
        extra: `**Deprecated:** причина\n${replacedBy("arch-bnd-01")}`,
      }),
    );
    const errors = validateRules(rules);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("само правило");
  });

  test("«—» без замены принимается", () => {
    const { rules } = parse(
      rule("arch-bnd-01", "Устаревшее", {
        status: "deprecated",
        extra: `**Deprecated:** причина\n${replacedBy("—")}`,
      }),
    );

    expect(validateRules(rules)).toEqual([]);
  });
});

describe("нумерация группы", () => {
  test("пропуск номера — ошибка", () => {
    const { rules } = parse(rule("arch-bnd-01") + rule("arch-bnd-03"));
    const errors = validateRules(rules);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("без пропусков");
  });

  test("01..n подряд принимается", () => {
    const { rules } = parse(rule("arch-bnd-01") + rule("arch-bnd-02"));

    expect(validateRules(rules)).toEqual([]);
  });
});

describe("C-4: профили и Applies to", () => {
  const groupsLine = (groups: string[]) => groups.map((group) => `\`${group}\``).join(", ");

  /** Writes `docs/profiles/*.md` into a throwaway root and loads them. */
  function profiles(files: Record<string, string>) {
    const root = mkdtempSync(join(tmpdir(), "arch-profiles-"));
    try {
      const dir = join(root, "docs/profiles");
      mkdirSync(dir, { recursive: true });
      for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
      return loadProfiles(dir, root);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }

  test("читает обе формулировки списка групп", () => {
    const loaded = profiles({
      "web.md": `# Профиль\n\nДействуют группы ${groupsLine(["bnd", "uc"])}. Дополнительно:\n`,
      "service.md": `# Профиль\n\nДействуют ${groupsLine(["bnd"])}. Дополнительно:\n`,
    });

    expect(loaded.map((profile) => [profile.name, profile.groups])).toEqual([
      ["service", ["bnd"]],
      ["web", ["bnd", "uc"]],
    ]);
  });

  test("группы правила нет в профиле — ошибка", () => {
    const { rules } = parse(rule("arch-sta-01", "Название", { applies: "web" }));
    const loaded = profiles({ "web.md": "# Профиль\n\nСписок групп ещё не заполнен.\n" });

    const errors = validateProfiles(rules, loaded);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("группы sta нет в профиле web");
  });

  test("all требует группу во всех профилях", () => {
    const { rules } = parse(rule("arch-sta-01", "Название", { applies: "all" }));
    const loaded = profiles({
      "web.md": `Действуют группы ${groupsLine(["sta"])}.\n`,
      "service.md": `Действуют ${groupsLine(["sta"])}.\n`,
      "lib.md": "# Профиль\n\nСписок групп ещё не заполнен.\n",
    });

    const errors = validateProfiles(rules, loaded);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("lib.md");
  });

  test("группа профиля без правил — ошибка", () => {
    const { rules } = parse(rule("arch-bnd-01", "Название", { applies: "web" }));
    const loaded = profiles({ "web.md": `Действуют группы ${groupsLine(["bnd", "rel"])}.\n` });

    const errors = validateProfiles(rules, loaded);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("группа rel не покрыта");
  });

  test("согласованные профили и правила — без ошибок", () => {
    const { rules } = parse(
      rule("arch-bnd-01", "Название", { applies: "all" }) + rule("arch-sta-01", "Название"),
    );
    const loaded = profiles({
      "web.md": `Действуют группы ${groupsLine(["bnd", "sta"])}.\n`,
      "service.md": `Действуют ${groupsLine(["bnd"])}.\n`,
    });

    expect(validateProfiles(rules, loaded)).toEqual([]);
  });
});

test("валидатор принимает правило из фикстуры", () => {
  const { rules } = parse(rule("arch-bnd-01"));
  expect(validateRules(rules)).toEqual([]);
});
