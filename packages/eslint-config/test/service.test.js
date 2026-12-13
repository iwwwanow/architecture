import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { ESLint } from "eslint";
import { ANY_NAME, DOMAIN_NAME } from "../src/naming.js";
import { service } from "../src/service.js";

function block(config, rule) {
  return config.find((entry) => entry.rules?.[rule]);
}

function policy(config, type) {
  return block(config, "boundaries/dependencies")
    .rules["boundaries/dependencies"][1].policies.find(
      (item) => item.from?.element?.type === type,
    );
}

describe("service config", () => {
  test("builds layer boundaries from the service tree", () => {
    const config = service({ root: "/project" });
    const boundaries = block(config, "boundaries/dependencies");

    expect(boundaries.settings["boundaries/root-path"]).toBe("/project");
    const elements = boundaries.settings["boundaries/elements"];
    expect(elements.filter((element) => !element.exclusive)).toEqual(
      ["entrypoints", "composition", "application", "domain", "infrastructure"].map((type) => ({
        type,
        pattern: `src/${type}`,
      })),
    );
  });

  test("splits infrastructure into exclusive sub-area elements", () => {
    const elements = block(service(), "boundaries/dependencies").settings["boundaries/elements"];
    const areas = ["presentation", "adapters", "workers", "repositories", "db", "localization", "shared"];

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
    const targets = (type) =>
      (Array.isArray(policy(service(), type).allow.to) ? policy(service(), type).allow.to : [policy(service(), type).allow.to])
        .filter((item) => item.element)
        .flatMap((item) => (Array.isArray(item.element.type) ? item.element.type : [item.element.type]));
    const external = (type) => {
      const to = policy(service(), type).allow.to;
      return (Array.isArray(to) ? to : [to]).some((item) => item.module?.origin?.includes("external"));
    };

    expect(targets("presentation")).toEqual(["application", "domain", "localization", "shared"]);
    expect(targets("adapters")).toEqual(["application", "domain", "localization", "repositories", "shared"]);
    expect(targets("workers")).toEqual(["application", "domain", "repositories", "localization", "shared"]);
    expect(targets("repositories")).toEqual(["application", "domain", "db", "shared"]);
    expect(targets("db")).toEqual(["domain", "shared"]);
    expect(targets("localization")).toEqual(["application"]);
    expect(targets("shared")).toEqual(["application", "domain"]);

    // The edges the rules already require: the schema a repository queries (db-01), the texts an
    // adapter or a worker shows (txt-01), the store contract an adapter is handed (uc-05), and the
    // key registry the loader checks against (txt-02). Each one goes through the sub-area barrel.
    expect(policy(service(), "repositories").allow.to).toContainEqual({
      element: { type: "db", fileInternalPath: "index.ts" },
    });
    expect(policy(service(), "adapters").allow.to).toContainEqual({
      element: { type: "repositories", fileInternalPath: "index.ts" },
    });

    // The siblings of an infrastructure sub-area are boundaries, not plumbing.
    expect(targets("presentation")).not.toContain("adapters");
    expect(targets("presentation")).not.toContain("workers");
    expect(targets("adapters")).not.toContain("presentation");
    expect(targets("adapters")).not.toContain("workers");
    expect(targets("adapters")).not.toContain("db");
    expect(targets("workers")).not.toContain("presentation");
    expect(targets("workers")).not.toContain("adapters");
    expect(targets("workers")).not.toContain("db");
    expect(targets("repositories")).not.toContain("adapters");
    expect(targets("repositories")).not.toContain("workers");
    expect(targets("db")).not.toContain("repositories");
    expect(targets("localization")).not.toContain("shared");

    for (const area of ["presentation", "adapters", "workers", "repositories", "db", "localization", "shared"]) {
      expect(external(area)).toBe(true);
    }
  });

  test("lets composition and entrypoints reach the sub-area barrels", () => {
    const allowedTypes = (type) => {
      const to = policy(service(), type).allow.to;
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
          "db",
          "localization",
          "shared",
        ]),
      );
    }
  });

  test("keeps the infrastructure barrel and the tests open to every sub-area", () => {
    const config = service();
    const barrel = policy(config, "infrastructure");
    expect(barrel.allow.to).toContainEqual({
      element: {
        type: ["presentation", "adapters", "workers", "repositories", "db", "localization", "shared"],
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
        "db",
        "localization",
        "shared",
      ]),
    );
  });

  test("allows zod and the workspace contracts in application", () => {
    const config = service({ applicationPackages: ["@scope/contract"] });

    expect(policy(config, "application").allow.to).toEqual([
      { element: { type: "domain", fileInternalPath: "index.ts" } },
      { module: { origin: "external", source: ["zod", "@scope/contract"] } },
    ]);
  });

  test("keeps entrypoints out of domain and inside the barrels", () => {
    const entrypoints = policy(service(), "entrypoints");

    expect(entrypoints.allow.to).toEqual([
      {
        element: {
          type: [
            "composition",
            "presentation",
            "adapters",
            "workers",
            "repositories",
            "db",
            "localization",
            "shared",
            "infrastructure",
            "application",
          ],
          fileInternalPath: "index.ts",
        },
      },
    ]);
  });

  test("bans the undeclared subpaths of an application package", () => {
    const config = service({ applicationPackages: ["@scope/lib/domain", "@scope/contract"] });
    const restricted = config.find(
      (entry) =>
        entry.rules?.["no-restricted-imports"] && entry.files?.includes("src/application/**/*.ts"),
    );

    expect(restricted.ignores).toEqual(["src/application/**/*.test.ts"]);
    expect(restricted.rules["no-restricted-imports"][1].patterns).toEqual([
      {
        group: ["@scope/lib/**", "!@scope/lib/domain"],
        message: expect.stringContaining("bnd-03"),
      },
    ]);
  });

  test("grants every declared subpath of one package", () => {
    const config = service({
      applicationPackages: ["@scope/lib/domain", "@scope/lib/contract", "some-lib/port"],
    });
    const restricted = config.find(
      (entry) =>
        entry.rules?.["no-restricted-imports"] && entry.files?.includes("src/application/**/*.ts"),
    );

    expect(restricted.rules["no-restricted-imports"][1].patterns).toEqual([
      {
        group: ["@scope/lib/**", "!@scope/lib/domain", "!@scope/lib/contract"],
        message: expect.any(String),
      },
      { group: ["some-lib/**", "!some-lib/port"], message: expect.any(String) },
    ]);
  });

  test("refuses an undeclared subpath and passes the declared ones", async () => {
    const eslint = new ESLint({
      cwd: import.meta.dirname,
      overrideConfig: service({
        root: import.meta.dirname,
        aliases: ["server/*"],
        applicationPackages: ["@scope/lib/domain", "@scope/contract"],
      }),
      overrideConfigFile: true,
      ignore: false,
    });
    const restricted = async (source) => {
      const [result] = await eslint.lintText(source, {
        filePath: `${import.meta.dirname}/src/application/x.ts`,
      });
      return result.messages
        .filter((message) => message.ruleId === "no-restricted-imports")
        .map((message) => message.message);
    };

    expect(await restricted('import "@scope/lib/infrastructure";')).toEqual([
      expect.stringContaining("applicationPackages"),
    ]);
    expect(await restricted('import "@scope/lib/domain";')).toEqual([]);
    expect(await restricted('import "@scope/lib/domain/internal";')).toEqual([
      expect.stringContaining("applicationPackages"),
    ]);
    expect(await restricted('import "@scope/contract";')).toEqual([]);
    expect(await restricted('import "../domain";')).toEqual([expect.stringContaining("server/*")]);
  }, 20_000);

  test("keeps a package without a subpath on the boundaries policy", () => {
    const config = service({ applicationPackages: ["@scope/contract"] });

    expect(
      config.some(
        (entry) =>
          entry.rules?.["no-restricted-imports"] && entry.files?.includes("src/application/**/*.ts"),
      ),
    ).toBe(false);
  });

  describe("closed application packages", () => {
    let root;

    beforeAll(() => {
      // The hole this option closes: boundaries resolves a live workspace subpath to a file, so the
      // package never reaches an element and `checkAllOrigins` sees nothing to check.
      root = mkdtempSync(path.join(tmpdir(), "eslint-config-closed-"));
      const lib = path.join(root, "node_modules/@scope/lib");
      mkdirSync(path.join(lib, "infrastructure"), { recursive: true });
      writeFileSync(
        path.join(lib, "package.json"),
        JSON.stringify({
          name: "@scope/lib",
          version: "0.0.0",
          type: "module",
          exports: { "./infrastructure": "./infrastructure/index.ts" },
        }),
      );
      writeFileSync(path.join(lib, "infrastructure/index.ts"), "export const layer = 1;\n");
      writeFileSync(
        path.join(root, "tsconfig.json"),
        JSON.stringify({
          compilerOptions: {
            target: "ESNext",
            module: "ESNext",
            moduleResolution: "Bundler",
            strict: true,
            noEmit: true,
          },
          include: ["src"],
        }),
      );
      mkdirSync(path.join(root, "src/application"), { recursive: true });
    });

    afterAll(() => {
      if (root) rmSync(root, { recursive: true, force: true });
    });

    test("bans the bare name and every subpath", () => {
      const config = service({ closedApplicationPackages: ["@scope/lib"] });
      const restricted = config.find(
        (entry) =>
          entry.rules?.["no-restricted-imports"] && entry.files?.includes("src/application/**/*.ts"),
      );

      expect(restricted.rules["no-restricted-imports"][1].patterns).toEqual([
        {
          group: ["@scope/lib", "@scope/lib/**"],
          message: expect.stringContaining("bnd-03"),
        },
      ]);
    });

    test("refuses a closed package whose live subpath resolves to a workspace file", async () => {
      const restricted = async (source, options) => {
        const eslint = new ESLint({
          cwd: root,
          overrideConfig: service({ root, ...options }),
          overrideConfigFile: true,
          ignore: false,
        });
        const [result] = await eslint.lintText(source, {
          filePath: path.join(root, "src/application/x.ts"),
        });
        return result.messages
          .filter((message) => message.ruleId === "no-restricted-imports")
          .map((message) => message.message);
      };

      expect(
        await restricted('import "@scope/lib/infrastructure";', {
          closedApplicationPackages: ["@scope/lib"],
        }),
      ).toEqual([expect.stringContaining("@scope/lib")]);
      expect(
        await restricted('import "@scope/lib";', { closedApplicationPackages: ["@scope/lib"] }),
      ).toEqual([expect.stringContaining("@scope/lib")]);
    }, 20_000);
  });

  test("keeps the cross-layer ban next to the subpath ban", () => {
    // A later `no-restricted-imports` block replaces the options of an earlier one for the same file,
    // so the application block must carry the alias patterns too.
    const config = service({ aliases: ["server/*"], applicationPackages: ["@scope/lib/domain"] });
    const restricted = config.find(
      (entry) =>
        entry.rules?.["no-restricted-imports"] && entry.files?.includes("src/application/**/*.ts"),
    );
    const patterns = restricted.rules["no-restricted-imports"][1].patterns;

    expect(patterns[0].group[0]).toBe("../**/application");
    expect(patterns[0].message).toContain("server/*");
    expect(patterns[1].group).toEqual(["@scope/lib/**", "!@scope/lib/domain"]);
  });

  test("puts the domain naming override in its own block", () => {
    const config = service();
    const names = block(config, "check-file/filename-naming-convention");

    expect(names.rules["check-file/filename-naming-convention"][1]).toEqual({
      "src/**/*": ANY_NAME,
    });
    expect(names.ignores).toContain("src/domain/**/*");

    const override = config.find(
      (entry) =>
        entry.rules?.["check-file/filename-naming-convention"]?.[1]?.["src/domain/**/*"],
    );
    expect(override.rules["check-file/filename-naming-convention"][1]).toEqual({
      "src/domain/**/*": DOMAIN_NAME,
    });
  });

  test("enforces the layer barrels through the aliases", () => {
    const config = service({ root: "/project", aliases: ["server/*"] });

    const imports = block(config, "import-x/no-internal-modules");
    expect(imports.settings["import-x/internal-regex"]).toBe("^server/");
    const allow = imports.rules["import-x/no-internal-modules"][1].allow;
    expect(allow).toContain("server/*");
    expect(allow).toContain("**/application/**/index.ts");
    expect(allow).not.toContain("**/application/**");

    const restricted = block(config, "no-restricted-imports");
    const patterns = restricted.rules["no-restricted-imports"][1].patterns[0];
    expect(patterns.group).toEqual([
      "../**/application",
      "../**/application/**",
      "../**/domain",
      "../**/domain/**",
      "../**/infrastructure",
      "../**/infrastructure/**",
      "../**/entrypoints",
      "../**/entrypoints/**",
    ]);
    expect(patterns.message).toContain("server/*");
  });

  test("enforces directory barrels without aliases", () => {
    const config = service();

    const imports = block(config, "import-x/no-internal-modules");
    expect(imports.rules["import-x/no-internal-modules"][1].allow).toEqual([
      "**/application/**/index.ts",
      "**/domain/**/index.ts",
      "**/infrastructure/**/index.ts",
      "**/presentation/**/index.ts",
    ]);
    expect(block(config, "no-restricted-imports")).toBeUndefined();
  });

  test("keeps type imports on their own statement", () => {
    const specifiers = block(service(), "import-x/consistent-type-specifier-style");

    expect(specifiers.files).toEqual(["src/**/*.ts"]);
    expect(specifiers.rules["import-x/consistent-type-specifier-style"]).toEqual([
      "error",
      "prefer-top-level",
    ]);
  });

  test("carries no project names of its own", () => {
    const plain = { rules: [], settings: [], ignores: [] };
    for (const entry of service()) {
      plain.rules.push(entry.rules ?? null);
      plain.settings.push(entry.settings ?? null);
      plain.ignores.push(entry.ignores ?? null);
    }
    expect(JSON.stringify(plain)).not.toMatch(/xtc-toaster|kanalveschaniya/);
  });
});
