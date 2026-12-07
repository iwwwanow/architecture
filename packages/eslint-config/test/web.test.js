import { describe, expect, test } from "bun:test";
import { ANY_NAME, SCOPE_DIRS, SCOPES } from "../src/naming.js";
import { web } from "../src/web.js";

function block(config, rule) {
  return config.find((entry) => entry.rules?.[rule]);
}

describe("web config", () => {
  test("builds a flat config from the project options", () => {
    const config = web({
      root: "/project",
      applicationPackages: ["@scope/contract"],
      aliases: ["web/*"],
    });

    expect(Array.isArray(config)).toBe(true);

    const boundaries = block(config, "boundaries/dependencies");
    expect(boundaries.settings["boundaries/root-path"]).toBe("/project");
    expect(boundaries.settings["boundaries/elements"]).toContainEqual({
      type: "entrypoints",
      pattern: "src/entrypoints",
    });

    const policy = boundaries.rules["boundaries/dependencies"][1].policies.find(
      (item) => item.from?.element?.type === "application",
    );
    expect(policy.allow.to.module).toEqual({
      origin: "external",
      source: ["@scope/contract"],
    });

    const imports = block(config, "import-x/no-internal-modules");
    expect(imports.settings["import-x/internal-regex"]).toBe("^web/");
    expect(imports.rules["import-x/no-internal-modules"][1].allow).toContain("web/*");
  });

  test("carries no project names of its own", () => {
    const plain = { rules: [], settings: [], ignores: [] };
    for (const entry of web()) {
      plain.rules.push(entry.rules ?? null);
      plain.settings.push(entry.settings ?? null);
      plain.ignores.push(entry.ignores ?? null);
    }
    expect(JSON.stringify(plain)).not.toMatch(/xtc-toaster|kanalveschaniya/);
  });

  test("keeps application closed when no packages are given", () => {
    const policy = block(web(), "boundaries/dependencies")
      .rules["boundaries/dependencies"][1].policies.find(
        (item) => item.from?.element?.type === "application",
      );
    expect(policy).toBeUndefined();
  });

  test("merges naming overrides and scope dirs", () => {
    const config = web({
      namingOverrides: { "src/presentation/components/nodes/*": "*(index)" },
      scopeDirs: { "*.fixture.ts": "**/tests/fixtures/" },
    });

    const names = block(config, "check-file/filename-naming-convention");
    expect(names.rules["check-file/filename-naming-convention"][1]).toEqual({
      "src/**/*": ANY_NAME,
    });
    expect(names.ignores).toContain("src/presentation/components/nodes/*");

    const override = config.find(
      (entry) =>
        entry.rules?.["check-file/filename-naming-convention"]?.[1]?.[
          "src/presentation/components/nodes/*"
        ],
    );
    expect(override.rules["check-file/filename-naming-convention"][1]).toEqual({
      "src/presentation/components/nodes/*": "*(index)",
    });

    const dirs = block(config, "check-file/folder-match-with-fex");
    expect(dirs.rules["check-file/folder-match-with-fex"][1]).toMatchObject({
      "*.fixture.ts": "**/tests/fixtures/",
      "*.use-case.ts": "**/application/use-cases/**",
    });
  });
});

describe("naming", () => {
  test("lists the web scopes and pins the two plain entry files", () => {
    expect(SCOPES).toContain("use-case");
    expect(SCOPES).toContain("component");
    expect(SCOPES).toContain("localization");
    expect(SCOPE_DIRS["*.localization.ts"]).toBe("**/infrastructure/localization/");
    expect(SCOPE_DIRS["*.helper.ts"]).toBe("**/infrastructure/shared/");
    expect(SCOPE_DIRS["@(main).ts"]).toBe("**/entrypoints/");
    expect(SCOPE_DIRS["@(config).ts"]).toBe("@(src)/");
    expect(ANY_NAME).toContain("index|main|config");
  });
});
