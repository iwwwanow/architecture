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

  test("enters every directory through its barrel", () => {
    const allow = block(web(), "import-x/no-internal-modules").rules["import-x/no-internal-modules"][1]
      .allow;

    expect(allow).toContain("**/application/**/index.ts");
    expect(allow).not.toContain("**/application/**");
  });

  test("refuses a relative import that climbs out of the layer", () => {
    const restricted = block(web({ aliases: ["web/*"] }), "no-restricted-imports");
    const patterns = restricted.rules["no-restricted-imports"][1].patterns[0];

    expect(patterns.group).toEqual([
      "../**/application",
      "../**/application/**",
      "../**/infrastructure",
      "../**/infrastructure/**",
      "../**/entrypoints",
      "../**/entrypoints/**",
    ]);
    expect(patterns.message).toContain("web/application");
  });

  test("keeps type imports on their own statement", () => {
    const specifiers = block(web(), "import-x/consistent-type-specifier-style");

    expect(specifiers.files).toEqual(["src/**/*.ts", "src/**/*.svelte"]);
    expect(specifiers.rules["import-x/consistent-type-specifier-style"]).toEqual([
      "error",
      "prefer-top-level",
    ]);
  });

  test("splits infrastructure into exclusive sub-area elements", () => {
    const elements = block(web(), "boundaries/dependencies").settings["boundaries/elements"];
    const areas = ["presentation", "adapters", "workers", "repositories", "localization", "shared"];

    for (const area of areas) {
      expect(elements).toContainEqual({
        type: area,
        pattern: `src/infrastructure/${area}`,
        exclusive: true,
      });
    }

    // A later descriptor would leave both types on the file, with `infrastructure` as the main one.
    const general = elements.findIndex((element) => element.pattern === "src/infrastructure");
    for (const area of areas) {
      const index = elements.findIndex((element) => element.pattern === `src/infrastructure/${area}`);
      expect(index).toBeLessThan(general);
    }
  });

  test("gives each infrastructure sub-area its own direction", () => {
    const policies = block(web(), "boundaries/dependencies").rules["boundaries/dependencies"][1]
      .policies;
    const targets = (type) => {
      const to = policies.find((item) => item.from?.element?.type === type).allow.to;
      return (Array.isArray(to) ? to : [to])
        .filter((item) => item.element)
        .map((item) => item.element.type);
    };
    const external = (type) => {
      const to = policies.find((item) => item.from?.element?.type === type).allow.to;
      return (Array.isArray(to) ? to : [to]).some((item) =>
        item.module?.origin?.includes("external"),
      );
    };

    expect(targets("presentation")).toEqual(["application", "localization", "shared"]);
    expect(targets("adapters")).toEqual(["application", "shared"]);
    expect(targets("workers")).toEqual(["application", "repositories", "shared"]);
    expect(targets("repositories")).toEqual(["application", "shared"]);
    expect(targets("localization")).toEqual([]);
    expect(targets("shared")).toEqual(["application"]);

    // The siblings of an infrastructure sub-area are boundaries, not plumbing.
    expect(targets("presentation")).not.toContain("adapters");
    expect(targets("adapters")).not.toContain("presentation");
    expect(targets("localization")).not.toContain("shared");

    for (const area of [
      "presentation",
      "adapters",
      "workers",
      "repositories",
      "localization",
      "shared",
    ]) {
      expect(external(area)).toBe(true);
    }
  });

  test("lets composition and entrypoints reach the sub-area barrels", () => {
    const policies = block(web(), "boundaries/dependencies").rules["boundaries/dependencies"][1]
      .policies;
    const allowedTypes = (type) => {
      const to = policies.find((item) => item.from?.element?.type === type).allow.to;
      return (Array.isArray(to) ? to : [to]).flatMap((item) =>
        Array.isArray(item.element?.type) ? item.element.type : [item.element?.type],
      );
    };

    for (const type of ["composition", "entrypoints"]) {
      expect(allowedTypes(type)).toEqual(
        expect.arrayContaining([
          "presentation",
          "adapters",
          "workers",
          "repositories",
          "localization",
          "shared",
        ]),
      );
    }
  });

  test("keeps the infrastructure barrel and the tests open to every sub-area", () => {
    const config = web();
    const policies = block(config, "boundaries/dependencies").rules["boundaries/dependencies"][1]
      .policies;
    const barrel = policies.find((item) => item.from?.element?.type === "infrastructure");
    expect(barrel.allow.to).toContainEqual({
      element: {
        type: ["presentation", "adapters", "workers", "repositories", "localization", "shared"],
        fileInternalPath: "index.ts",
      },
    });

    const tests = config.filter((entry) => entry.rules?.["boundaries/dependencies"]).at(-1);
    expect(tests.rules["boundaries/dependencies"][1].policies[0].from.element.type).toEqual(
      expect.arrayContaining([
        "presentation",
        "adapters",
        "workers",
        "repositories",
        "localization",
        "shared",
      ]),
    );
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
    expect(SCOPE_DIRS["*.localization.ts"]).toBe("**/{infrastructure,application}/localization/");
    expect(SCOPE_DIRS["*.helper.ts"]).toBe("**/infrastructure/shared/");
    expect(SCOPE_DIRS["@(main).ts"]).toBe("**/entrypoints/");
    expect(SCOPE_DIRS["@(config).ts"]).toBe("@(src)/");
    expect(ANY_NAME).toContain("index|main|config");
  });
});
