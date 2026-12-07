// Naming vocabulary of the web profile (arch-nam-01): a name is `kebab-case.scope.ext`, the scope says
// what a file is and the tree says where it may live. `check-file` compares the pattern against the file
// name with its last extension stripped (`add-key.use-case.ts` → `add-key.use-case`), so scopes are
// spelled without the final `.ts` / `.svelte`.

export const KEBAB = "+([a-z0-9])*(@(-+([a-z0-9])))";

export const SCOPES = [
  "entity",
  "repository",
  "repository.svelte",
  "repository.test",
  "port",
  "port.test",
  "adapter",
  "adapter.test",
  "use-case",
  "use-case.test",
  "mapper",
  "mapper.test",
  "store.svelte",
  "hook",
  "hook.svelte",
  "hook.test",
  "context",
  "util",
  "util.test",
  "localization",
  "localization.test",
  "component",
  "layout",
  "entrypoint",
  "module",
];

export const SCOPED = `${KEBAB}.@(${SCOPES.join("|")})`;

// The global pattern is the allowlist: every file is checked, an unknown scope is a violation, not a skip.
export const ANY_NAME = `@(${SCOPED}|index|main|config)`;

// scope → the directories it may live in (micromatch on the folder path, trailing slash). Both the key and
// the value are globs: `@(main).ts` / `@(src)/` cover the plain entry files.
export const SCOPE_DIRS = Object.freeze({
  "*.entity.ts": "**/application/entities/",
  "*.repository.ts": "**/@(application|infrastructure)/repositories/",
  "*.repository.svelte.ts": "**/infrastructure/repositories/",
  "*.repository.test.ts": "**/infrastructure/repositories/",
  "*.port.ts": "**/application/ports/",
  "*.port.test.ts": "**/application/ports/",
  "*.adapter.ts": "**/infrastructure/adapters/",
  "*.adapter.test.ts": "**/infrastructure/adapters/",
  "*.use-case.ts": "**/application/use-cases/**",
  "*.use-case.test.ts": "**/application/use-cases/**",
  "*.mapper.ts": "**/application/mappers/",
  "*.mapper.test.ts": "**/application/mappers/",
  "*.module.ts": "**/composition/",
  "*.store.svelte.ts": "**/presentation/state/",
  "*.hook.ts": "**/presentation/hooks/",
  "*.hook.svelte.ts": "**/presentation/hooks/",
  "*.hook.test.ts": "**/presentation/hooks/",
  "*.context.ts": "**/presentation/state/",
  "*.util.ts": "**/@(presentation|application/shared)/**",
  "*.util.test.ts": "**/@(presentation|application/shared)/**",
  "*.localization.ts": "**/presentation/localization/",
  "*.localization.test.ts": "**/presentation/localization/",
  "*.component.svelte": "**/presentation/components/**",
  "*-node.component.svelte": "**/presentation/components/nodes/",
  "*-panel.component.svelte": "**/presentation/components/panels/",
  "*.layout.svelte": "**/presentation/layouts/",
  "*.entrypoint.ts": "**/entrypoints/",
  "*.entrypoint.svelte": "**/entrypoints/",
  "@(main).ts": "**/entrypoints/",
  // the one env read (src/config.ts), loaded by the entrypoint and passed down
  "@(config).ts": "@(src)/",
});
