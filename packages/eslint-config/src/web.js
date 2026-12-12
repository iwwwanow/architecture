import path from "node:path";
import boundaries from "eslint-plugin-boundaries";
import checkFile from "eslint-plugin-check-file";
import importX from "eslint-plugin-import-x";
import svelte from "eslint-plugin-svelte";
import ts from "typescript-eslint";
import { ANY_NAME, SCOPE_DIRS } from "./naming.js";

const LAYERS = ["entrypoints", "composition", "presentation", "infrastructure", "application"];

/**
 * Infrastructure sub-areas are boundaries of their own: a sibling import (`presentation` → `adapters`)
 * is a boundary violation, and each area has its own allowed direction. `exclusive` matters — without
 * it a file keeps both its sub-area and `infrastructure` as types, and the main type stays
 * `infrastructure`. Sub-areas are listed before the general layer accordingly.
 */
const INFRASTRUCTURE_SUB_AREAS = [
  "presentation",
  "adapters",
  "workers",
  "repositories",
  "localization",
  "shared",
];

/**
 * @typedef {object} WebConfigOptions
 * @property {string} [root] project root (where `src/` lives); defaults to `process.cwd()`, pass
 *   `import.meta.dirname` from the project's `eslint.config.js` to make it independent of the cwd.
 * @property {string} [tsconfig] tsconfig path relative to `root`; defaults to `tsconfig.json`.
 * @property {string[]} [applicationPackages] external packages `application` may import; default `[]`.
 *   Everything else external is reachable only from `presentation` / `infrastructure` / tests.
 * @property {string[]} [aliases] tsconfig path aliases that point inside the project (`web/*`); they are
 *   treated as internal and allowed to be imported deeply.
 * @property {string} [internalRegex] overrides the `import-x/internal-regex` derived from `aliases`.
 * @property {string[]} [deepImports] additional package subpaths allowed by
 *   `import-x/no-internal-modules`; `svelte/*` and stylesheets are always allowed.
 * @property {string[]} [ignores] extra global ignores; defaults to `dist/**`.
 * @property {Record<string, string>} [scopeDirs] extra `check-file/folder-match-with-fex` entries or
 *   overrides of the defaults.
 * @property {Record<string, string>} [namingOverrides] extra `check-file/filename-naming-convention`
 *   patterns for directories that name files by role beyond the scope.
 */

function aliasToRegex(alias) {
  const prefix = alias.replace(/\*+$/, "").replace(/\/+$/, "");
  return `^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/`;
}

/**
 * Flat ESLint config for the web profile: layer boundaries, directory barrels, file names and scopes.
 *
 * @param {WebConfigOptions} [options]
 * @returns {import("eslint").Linter.Config[]}
 */
export function web(options = {}) {
  const root = path.resolve(options.root ?? process.cwd());
  const tsconfig = path.resolve(root, options.tsconfig ?? "tsconfig.json");
  const aliases = options.aliases ?? [];
  const applicationPackages = options.applicationPackages ?? [];
  const internalRegex = options.internalRegex ?? aliases.map(aliasToRegex).join("|");
  const deepImports = ["svelte/*", "**/*.css", ...(options.deepImports ?? [])];
  const scopeDirs = { ...SCOPE_DIRS, ...options.scopeDirs };
  const namingOverrides = options.namingOverrides ?? {};

  // `check-file` checks every matching pattern, so an override and the global allowlist must not
  // overlap: each override gets its own config and the global block ignores its directories.
  const namingBlocks = Object.entries(namingOverrides).map(([pattern, namingPattern]) => ({
    files: [pattern],
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": ["error", { [pattern]: namingPattern }],
    },
  }));

  const tsFiles = "src/**/*.ts";
  const svelteFiles = "src/**/*.svelte";
  const sourceFiles = [tsFiles, svelteFiles];
  const testFiles = "src/**/*.test.ts";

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

  // The only place that picks concrete implementations (arch-bnd-05). External packages are listed
  // explicitly; `application` imports nothing else from the outside.
  const applicationPolicy = applicationPackages.length
    ? [
        {
          from: { element: { type: "application" } },
          allow: { to: { module: { origin: "external", source: applicationPackages } } },
        },
      ]
    : [];

  return [
    { ignores: ["dist/**", ...(options.ignores ?? [])] },
    ...svelte.configs["flat/base"],
    {
      files: [tsFiles],
      languageOptions: { parser: ts.parser },
    },
    {
      files: [svelteFiles],
      languageOptions: { parserOptions: { parser: ts.parser } },
    },
    {
      // One form for a type: a top-level `import type { A }`, never an inline `type A` in a value
      // import. Types are erased at compile, so the extra statement costs nothing at runtime and keeps
      // the value/type boundary visible; `eslint --fix` rewrites the inline form.
      files: sourceFiles,
      plugins: { "import-x": importX },
      rules: {
        "import-x/consistent-type-specifier-style": ["error", "prefer-top-level"],
      },
    },
    {
      files: sourceFiles,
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
      files: sourceFiles,
      plugins: { "check-file": checkFile },
      rules: {
        "check-file/folder-match-with-fex": ["error", scopeDirs],
      },
    },
    {
      // Dependency direction and entry points: entrypoints → composition → all layers; presentation /
      // infrastructure → application, application → itself. A cross-layer import goes through the layer's
      // `index.ts`; within a layer, `import-x/no-internal-modules` below enforces the directory barrels.
      // Tests are handled after this block: they may cross layers freely, but imports still go through barrels.
      files: sourceFiles,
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
                  to: {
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
                },
              },
              {
                from: { element: { type: "composition" } },
                allow: {
                  to: [
                    {
                      element: {
                        type: [...INFRASTRUCTURE_SUB_AREAS, "infrastructure", "application"],
                        fileInternalPath: "index.ts",
                      },
                    },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "presentation" } },
                allow: {
                  to: [
                    { element: { type: "application", fileInternalPath: "index.ts" } },
                    { element: { type: "localization", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "adapters" } },
                allow: {
                  to: [
                    { element: { type: "application", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "workers" } },
                allow: {
                  to: [
                    { element: { type: "application", fileInternalPath: "index.ts" } },
                    { element: { type: "repositories", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "repositories" } },
                allow: {
                  to: [
                    { element: { type: "application", fileInternalPath: "index.ts" } },
                    { element: { type: "shared" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "localization" } },
                allow: { to: { module: { origin: ["external", "core"] } } },
              },
              {
                from: { element: { type: "shared" } },
                allow: {
                  to: [
                    { element: { type: "application", fileInternalPath: "index.ts" } },
                    { module: { origin: ["external", "core"] } },
                  ],
                },
              },
              {
                from: { element: { type: "infrastructure" } },
                allow: {
                  to: [
                    { element: { type: "application", fileInternalPath: "index.ts" } },
                    // The layer barrel re-exports its sub-areas; the parts themselves stay separated.
                    {
                      element: { type: INFRASTRUCTURE_SUB_AREAS, fileInternalPath: "index.ts" },
                    },
                  ],
                },
              },
              ...applicationPolicy,
              {
                from: { element: { type: ["entrypoints", "presentation", "infrastructure"] } },
                allow: { to: { module: { origin: ["external", "core"] } } },
              },
            ],
          },
        ],
      },
    },
    {
      // Tests wire fakes across layers: any direction, any package — but imports still go through layer and
      // directory barrels.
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
      // Directory barrels in every layer: a directory with `index.ts` is entered through it, `application`
      // included — the directory barrel is not the layer barrel, so it cannot cycle the layer (nam-04).
      // Layer aliases are resolved through tsconfig paths; deep externals and stylesheets are not modules.
      files: sourceFiles,
      plugins: { "import-x": importX },
      settings: importSettings,
      rules: {
        "import-x/no-internal-modules": [
          "error",
          {
            allow: [
              ...aliases,
              ...deepImports,
              "**/presentation/**/index.ts",
              "**/infrastructure/**/index.ts",
              "**/application/**/index.ts",
            ],
          },
        ],
      },
    },
    {
      // A cross-layer import goes through the layer's alias (`web/application`, `web/infrastructure`,
      // `web/entrypoints`) — arch-nam-04. A relative path that climbs out of the current layer is refused:
      // inside a layer and inside a sub-area the relative path stays. `**` matches the `..` segments too.
      files: sourceFiles,
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: [
                  "../**/application",
                  "../**/application/**",
                  "../**/infrastructure",
                  "../**/infrastructure/**",
                  "../**/entrypoints",
                  "../**/entrypoints/**",
                ],
                message:
                  "Межслойный импорт — через алиас слоя (web/application, web/infrastructure, web/entrypoints).",
              },
            ],
          },
        ],
      },
    },
    {
      // A layer may import only the packages its own package.json declares. The rule picks the nearest
      // package.json, so the per-layer split needs no extra options. Layer aliases are internal, not npm
      // packages: the rule skips them, their direction is `boundaries/dependencies`' business.
      // devDependencies are test-only: source may not import them.
      files: sourceFiles,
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
