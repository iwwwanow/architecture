import { describe, expect, test } from "bun:test";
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
    expect(boundaries.settings["boundaries/elements"]).toEqual(
      ["entrypoints", "composition", "application", "domain", "infrastructure"].map((type) => ({
        type,
        pattern: `src/${type}`,
      })),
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
          type: ["composition", "application", "infrastructure"],
          fileInternalPath: "index.ts",
        },
      },
    ]);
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
