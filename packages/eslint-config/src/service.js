import path from "node:path";
import boundaries from "eslint-plugin-boundaries";
import checkFile from "eslint-plugin-check-file";
import importX from "eslint-plugin-import-x";
import ts from "typescript-eslint";
import { ANY_NAME, DOMAIN_NAME, SCOPE_DIRS } from "./naming.js";

const LAYERS = ["entrypoints", "composition", "application", "domain", "infrastructure"];

/**
 * Infrastructure sub-areas are boundaries of their own: a sibling import (`presentation` → `adapters`)
 * is a boundary violation, and each area has its own allowed direction. `exclusive` matters — without
 * it a file keeps both its sub-area and `infrastructure` as types, and the main type stays
 * `infrastructure`. Sub-areas are listed before the general layer accordingly. `db` is an area too:
 * without it a `db/` import from `presentation` would pass as the same layer.
 */
const INFRASTRUCTURE_SUB_AREAS = [
  "presentation",
  "adapters",
  "workers",
  "repositories",
  "db",
  "localization",
  "shared",
];

/**
 * @typedef {object} ServiceConfigOptions
 * @property {string} [root] project root (where `src/` lives); defaults to `process.cwd()`, pass
 *   `import.meta.dirname` from the project's `eslint.config.js` to make it independent of the cwd.
 * @property {string} [tsconfig] tsconfig path relative to `root`; defaults to `tsconfig.json`.
 * @property {string[]} [applicationPackages] workspace contracts `application` may import besides
 *   `zod` (bnd-03); everything else external is reachable only from the outer layers and tests. An
 *   entry may name a package subpath (`@scope/lib/domain`): such a package is then open to
 *   `application` through the declared subpaths only.
 * @property {string[]} [closedApplicationPackages] workspace packages `application` may not import at
 *   all — neither the bare name nor a subpath (`@scope/lib`). boundaries cannot see this: a live
 *   workspace subpath resolves to an internal file, gets no element and escapes `checkAllOrigins`.
 *   A package belongs here instead of `applicationPackages`; if both name it, closed wins.
 * @property {string[]} [aliases] tsconfig path aliases that point inside the project (`server/*`); the
 *   layer barrels are imported through them, and they are treated as internal so
 *   `import-x/no-extraneous-dependencies` does not mistake them for packages. With aliases passed the
 *   config also refuses relative paths across layers (nam-04); directory barrels are enforced either
 *   way, without them a service keeps relative paths between layers.
 * @property {string[]} [deepImports] additional package subpaths allowed by
 *   `import-x/no-internal-modules`.
 * @property {string} [internalRegex] overrides the `import-x/internal-regex` derived from `aliases`.
 * @property {string[]} [ignores] extra global ignores; defaults to `dist/**`.
 * @property {Record<string, string>} [scopeDirs] extra `check-file/folder-match-with-fex` entries or
 *   overrides of the defaults.
 * @property {Record<string, string>} [namingOverrides] extra `check-file/filename-naming-convention`
 *   patterns for directories that name files by role beyond the scope. Each override gets its own
 *   config block; the global allowlist ignores the directory.
 */

function aliasToRegex(alias) {
  const prefix = alias.replace(/\*+$/, "").replace(/\/+$/, "");
  return `^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/`;
}

/**
 * `applicationPackages` may name a workspace subpath (`@scope/lib/domain`). A package declared with a
 * subpath is closed to `application` except for the declared barrels: the rule bans the rest of the
 * package and lets the declared subpaths through (bnd-03). The import string is matched before
 * resolution — boundaries sees the resolved workspace file instead of an external module and lets a
 * subpath the list never named pass. A package without a subpath keeps its `boundaries` policy.
 *
 * @param {string[]} applicationPackages
 * @returns {{ group: string[], message: string }[]}
 */
function applicationSubpathPatterns(applicationPackages) {
  const subpathsByPackage = new Map();
  for (const entry of applicationPackages) {
    const scoped = entry.startsWith("@");
    const parts = entry.split("/");
    // A scoped package name is two segments (`@scope/name`); the rest is the subpath.
    const packageName = scoped ? parts.slice(0, 2).join("/") : parts[0];
    const subpath = parts.slice(scoped ? 2 : 1).join("/");
    if (!subpath) continue;

    const subpaths = subpathsByPackage.get(packageName) ?? [];
    subpaths.push(subpath);
    subpathsByPackage.set(packageName, subpaths);
  }

  return [...subpathsByPackage].map(([packageName, subpaths]) => ({
    // `pkg/**` — any depth: a declared subpath is a layer barrel, not a directory to import from.
    group: [`${packageName}/**`, ...subpaths.map((subpath) => `!${packageName}/${subpath}`)],
    message: "application берёт только контракты, объявленные в applicationPackages (bnd-03).",
  }));
}

/**
 * A package `application` does not use is declared closed instead of open: the same resolution hole
 * lets any live subpath through, so the rule bans the bare name and every subpath (bnd-03).
 *
 * @param {string[]} closedApplicationPackages
 * @returns {{ group: string[], message: string }[]}
 */
function closedApplicationPatterns(closedApplicationPackages) {
  return closedApplicationPackages.map((packageName) => ({
    group: [packageName, `${packageName}/**`],
    message: `application не импортирует ${packageName}: пакет закрыт для слоя (bnd-03).`,
  }));
}

/**
 * Flat ESLint config for the service profile: layer direction, infrastructure sub-areas, directory
 * barrels, file names and scopes. The layer barrels are enforced through the aliases when the project
 * declares them (nam-04).
 *
 * @param {ServiceConfigOptions} [options]
 * @returns {import("eslint").Linter.Config[]}
 */
export function service(options = {}) {
  const root = path.resolve(options.root ?? process.cwd());
  const tsconfig = path.resolve(root, options.tsconfig ?? "tsconfig.json");
  const aliases = options.aliases ?? [];
  const deepImports = options.deepImports ?? [];
  // `zod` is the one external package application may always import (bnd-03); workspace contracts
  // are project-specific.
  const applicationPackages = [...new Set(["zod", ...(options.applicationPackages ?? [])])];
  const internalRegex = options.internalRegex ?? aliases.map(aliasToRegex).join("|");
  const scopeDirs = { ...SCOPE_DIRS, ...options.scopeDirs };
  const namingOverrides = { "src/domain/**/*": DOMAIN_NAME, ...options.namingOverrides };

  const sourceFiles = "src/**/*.ts";
  const testFiles = "src/**/*.test.ts";
  const applicationPatterns = [
    ...applicationSubpathPatterns(applicationPackages),
    ...closedApplicationPatterns(options.closedApplicationPackages ?? []),
  ];
  const crossLayerPattern = {
    group: [
      "../**/application",
      "../**/application/**",
      "../**/domain",
      "../**/domain/**",
      "../**/infrastructure",
      "../**/infrastructure/**",
      "../**/entrypoints",
      "../**/entrypoints/**",
    ],
    message: `Межслойный импорт — через алиас слоя (${aliases.join(", ")}).`,
  };

  // `check-file` checks every matching pattern, so an override and the global allowlist must not
  // overlap: each override gets its own config and the global block ignores its directories.
  const namingBlocks = Object.entries(namingOverrides).map(([pattern, namingPattern]) => ({
    files: [pattern],
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": ["error", { [pattern]: namingPattern }],
    },
  }));

  const resolver = { typescript: { project: tsconfig } };
  const boundarySettings = {
    "boundaries/root-path": root,
    "boundaries/elements": [
      ...INFRASTRUCTURE_SUB_AREAS.map((area) => ({
        type: area,
        pattern: `src/infrastructure/${area}`,
        exclusive: true,
      })),
      ...LAYERS.map((type) => ({ type, pattern: `src/${type}` })),
    ],
    "import/resolver": resolver,
    "import-x/resolver": resolver,
  };
  const importSettings = internalRegex
    ? { "import-x/resolver": resolver, "import-x/internal-regex": internalRegex }
    : { "import-x/resolver": resolver };

  return [
    { ignores: ["dist/**", ...(options.ignores ?? [])] },
    {
      files: [sourceFiles],
      languageOptions: { parser: ts.parser },
    },
    {
      // One form for a type: a top-level `import type { A }`, never an inline `type A` in a value
      // import. Types are erased at compile, so the extra statement costs nothing at runtime and keeps
      // the value/type boundary visible; `eslint --fix` rewrites the inline form.
      files: [sourceFiles],
      plugins: { "import-x": importX },
      rules: {
        "import-x/consistent-type-specifier-style": ["error", "prefer-top-level"],
      },
    },
    {
      files: [sourceFiles],
      ignores: Object.keys(namingOverrides),
      plugins: { "check-file": checkFile },
      rules: {
        "check-file/filename-naming-convention": [
          "error",
          {
            "src/**/*": ANY_NAME,
          },
        ],
      },
    },
    ...namingBlocks,
    {
      files: [sourceFiles],
      plugins: { "check-file": checkFile },
      rules: {
        "check-file/folder-match-with-fex": ["error", scopeDirs],
      },
    },
    {
      // Dependency direction: entrypoints → composition → layers; infrastructure → application →
      // domain; application → domain. Inside infrastructure the sub-areas are boundaries themselves:
      // presentation / adapters / workers / repositories / db / localization / shared, each with its
      // own direction. A cross-layer import goes through the layer's `index.ts`.
      // Tests are handled after this block: they may cross layers freely, still through barrels.
      files: [sourceFiles],
      ignores: [testFiles],
      plugins: { boundaries },
      settings: boundarySettings,
      rules: {
        "boundaries/dependencies": [
          "error",
          {
            default: "disallow",
            checkAllOrigins: true,
            policies: [
              {
                from: { element: { type: "entrypoints" } },
                allow: {
                  to: [
                    {
                      element: {
                        type: [
                          "composition",
                          ...INFRASTRUCTURE_SUB_AREAS,
                          "infrastructure",
                          "application",
                        ],
                        fileInternalPath: "index.ts",
                      },
                    },
                  ],
                },
              },
              {
                from: { element: { type: "composition" } },
                allow: {
                  to: [
                    {
                      element: {
                        type: [
                          ...INFRASTRUCTURE_SUB_AREAS,
                          "infrastructure",
                          "application",
                          "domain",
                        ],
                        fileInternalPath: "index.ts",
                      },
                    },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                // An incoming adapter: the scenarios it runs, the texts it shows and the helpers it
                // shares — not a sibling area (the queue, a repository) behind the application's back.
                from: { element: { type: "presentation" } },
                allow: {
                  to: [
                    { element: { type: ["application", "domain"], fileInternalPath: "index.ts" } },
                    { element: { type: "localization", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                // An outgoing adapter: one port or repository of the application, the texts it shows,
                // the store contract it is handed, and the domain types its implementation speaks in.
                // Texts are `localization` (txt-01); a `*.store.ts` contract lives next to its
                // implementation in `repositories` (uc-05), so the adapter reads that type from the
                // sub-area barrel.
                from: { element: { type: "adapters" } },
                allow: {
                  to: [
                    { element: { type: ["application", "domain"], fileInternalPath: "index.ts" } },
                    { element: { type: "localization", fileInternalPath: "index.ts" } },
                    { element: { type: "repositories", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                // A queue loop: the application's scenarios, the repositories it reads through and
                // the texts it shows (txt-01 — presentation, adapters and workers read `t`).
                from: { element: { type: "workers" } },
                allow: {
                  to: [
                    { element: { type: ["application", "domain"], fileInternalPath: "index.ts" } },
                    { element: { type: "repositories", fileInternalPath: "index.ts" } },
                    { element: { type: "localization", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                // A repository: the application's contract, the domain it speaks in, and the schema it
                // queries through the `db` barrel. The barrel also exports the connection, but opening
                // a second one is the composition's job — review keeps that out (db-01).
                from: { element: { type: "repositories" } },
                allow: {
                  to: [
                    { element: { type: ["application", "domain"], fileInternalPath: "index.ts" } },
                    { element: { type: "db", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                // The database itself: schema and queries; the application reads it through repositories.
                from: { element: { type: "db" } },
                allow: {
                  to: [
                    { element: { type: "domain", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                // The texts of the app: the locale files and the loader. The key registry is the
                // application's (txt-02), so the loader reads it through the layer barrel.
                from: { element: { type: "localization" } },
                allow: {
                  to: [
                    { element: { type: "application", fileInternalPath: "index.ts" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "shared" } },
                allow: {
                  to: [
                    { element: { type: ["application", "domain"], fileInternalPath: "index.ts" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "infrastructure" } },
                allow: {
                  to: [
                    { element: { type: ["application", "domain"], fileInternalPath: "index.ts" } },
                    // The layer barrel re-exports its sub-areas; the parts themselves stay separated.
                    { element: { type: INFRASTRUCTURE_SUB_AREAS, fileInternalPath: "index.ts" } },
                  ],
                },
              },
              {
                from: { element: { type: "application" } },
                allow: {
                  to: [
                    { element: { type: "domain", fileInternalPath: "index.ts" } },
                    { module: { origin: "external", source: applicationPackages } },
                  ],
                },
              },
              {
                from: {
                  element: { type: ["entrypoints", "presentation", "infrastructure"] },
                },
                allow: { to: { module: { origin: ["external", "core"] } } },
              },
            ],
          },
        ],
      },
    },
    // A directory is entered through its `index.ts` — in every layer, `application` included: the
    // directory barrel is not the layer barrel, so it cannot cycle the layer (nam-03, nam-04).
    {
      files: [sourceFiles],
      plugins: { "import-x": importX },
      settings: importSettings,
      rules: {
        "import-x/no-internal-modules": [
          "error",
          {
            allow: [
              ...aliases,
              ...deepImports,
              "**/application/**/index.ts",
              "**/domain/**/index.ts",
              "**/infrastructure/**/index.ts",
              "**/presentation/**/index.ts",
            ],
          },
        ],
      },
    },
    // A layer is entered through its alias (`server/application`); a relative path that climbs out of
    // the current layer is refused. The rules are added only when the project declared aliases: a
    // service without them keeps relative paths between layers.
    ...(aliases.length
      ? [
          {
            // A cross-layer import goes through the layer alias; a relative path that climbs out of the
            // current layer is refused. Inside a layer and inside a sub-area the relative path stays.
            files: [sourceFiles],
            rules: {
              "no-restricted-imports": ["error", { patterns: [crossLayerPattern] }],
            },
          },
        ]
      : []),
    // `application` reaches a workspace package only through the subpaths it declared, and a closed
    // package not at all. boundaries cannot do this: a workspace subpath resolves to an internal
    // file, not an external module, so any subpath passes. The block sits after the alias one — a
    // later `no-restricted-imports` block replaces the earlier options for the same file — and
    // repeats the cross-layer patterns.
    ...(applicationPatterns.length
      ? [
          {
            files: ["src/application/**/*.ts"],
            ignores: ["src/application/**/*.test.ts"],
            rules: {
              "no-restricted-imports": [
                "error",
                {
                  patterns: [
                    ...(aliases.length ? [crossLayerPattern] : []),
                    ...applicationPatterns,
                  ],
                },
              ],
            },
          },
        ]
      : []),
    {
      files: [testFiles],
      plugins: { boundaries },
      settings: boundarySettings,
      rules: {
        "boundaries/dependencies": [
          "error",
          {
            default: "disallow",
            checkAllOrigins: true,
            policies: [
              {
                from: { element: { type: [...LAYERS, ...INFRASTRUCTURE_SUB_AREAS] } },
                allow: {
                  to: [
                    {
                      element: {
                        type: [...LAYERS, ...INFRASTRUCTURE_SUB_AREAS],
                        fileInternalPath: "index.ts",
                      },
                    },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
            ],
          },
        ],
      },
    },
    {
      // A layer may import only the packages its own package.json declares. The rule picks the
      // nearest package.json, so the per-layer split needs no extra options. Layer aliases are
      // internal, not npm packages: their direction is `boundaries/dependencies`' business.
      // devDependencies are test-only: source may not import them.
      files: [sourceFiles],
      ignores: [testFiles],
      plugins: { "import-x": importX },
      settings: importSettings,
      rules: {
        "import-x/no-extraneous-dependencies": [
          "error",
          { devDependencies: false, includeInternal: false, includeTypes: true },
        ],
      },
    },
    {
      files: [testFiles],
      plugins: { "import-x": importX },
      settings: importSettings,
      rules: {
        "import-x/no-extraneous-dependencies": [
          "error",
          { includeInternal: false, includeTypes: true },
        ],
      },
    },
  ];
}
