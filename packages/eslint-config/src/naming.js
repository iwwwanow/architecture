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
  "helper",
  "helper.test",
  "use-case",
  "use-case.test",
  "mapper",
  "mapper.test",
  "store",
  "store.test",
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
  "handler",
  "handler.test",
  "transport",
  "transport.test",
  "worker",
  "worker.test",
  "db",
  "db.test",
  "schema",
  "schema.test",
  "entrypoint",
  "module",
];

export const SCOPED = `${KEBAB}.@(${SCOPES.join("|")})`;

/** `domain/` names files by concept, without a scope: `queue.ts`, `block-reason.test.ts`. */
export const DOMAIN_NAME = `@(${KEBAB}|${KEBAB}.test|index)`;

// The global pattern is the allowlist: every file is checked, an unknown scope is a violation, not a skip.
export const ANY_NAME = `@(${SCOPED}|index|main|config|config.test)`;

// scope → the directories it may live in (micromatch on the folder path, trailing slash). Both the key and
// the value are globs: `@(main).ts` / `@(src)/` cover the plain entry files.
export const SCOPE_DIRS = Object.freeze({
  "*.entity.ts": "**/application/entities/",
  "*.repository.ts": "**/@(application|infrastructure)/repositories/",
  "*.repository.svelte.ts": "**/infrastructure/repositories/",
  "*.repository.test.ts": "**/@(application|infrastructure)/repositories/",
  "*.store.ts": "**/infrastructure/repositories/",
  "*.store.test.ts": "**/infrastructure/repositories/",
  "*.store.svelte.ts": "**/infrastructure/presentation/state/",
  "*.port.ts": "**/application/ports/",
  "*.port.test.ts": "**/application/ports/",
  "*.adapter.ts": "**/infrastructure/adapters/",
  "*.adapter.test.ts": "**/infrastructure/adapters/",
  "*.helper.ts": "**/infrastructure/shared/",
  "*.helper.test.ts": "**/infrastructure/shared/",
  "*.use-case.ts": "**/application/use-cases/**",
  "*.use-case.test.ts": "**/application/use-cases/**",
  "*.mapper.ts": "**/application/mappers/",
  "*.mapper.test.ts": "**/application/mappers/",
  "*.module.ts": "**/composition/",
  "*.hook.ts": "**/infrastructure/presentation/hooks/",
  "*.hook.svelte.ts": "**/infrastructure/presentation/hooks/",
  "*.hook.test.ts": "**/infrastructure/presentation/hooks/",
  "*.context.ts": "**/infrastructure/presentation/state/",
  "*.util.ts": "**/{infrastructure/presentation,application/shared,infrastructure/db/utils}/**",
  "*.util.test.ts": "**/{infrastructure/presentation,application/shared,infrastructure/db/utils}/**",
  "*.localization.ts": "**/{infrastructure,application}/localization/",
  "*.localization.test.ts": "**/{infrastructure,application}/localization/",
  "*.component.svelte": "**/infrastructure/presentation/components/**",
  "*-node.component.svelte": "**/infrastructure/presentation/components/nodes/",
  "*-panel.component.svelte": "**/infrastructure/presentation/components/panels/",
  "*.layout.svelte": "**/infrastructure/presentation/layouts/",
  "*.handler.ts": "**/infrastructure/presentation/handlers/",
  "*.handler.test.ts": "**/infrastructure/presentation/handlers/",
  "*.transport.ts": "**/infrastructure/presentation/transport/",
  "*.transport.test.ts": "**/infrastructure/presentation/transport/",
  "*.worker.ts": "**/infrastructure/workers/",
  "*.worker.test.ts": "**/infrastructure/workers/",
  "*.db.ts": "**/infrastructure/db/",
  "*.db.test.ts": "**/infrastructure/db/",
  "*.schema.ts": "**/infrastructure/db/schema/",
  "*.schema.test.ts": "**/infrastructure/db/schema/",
  "*.entrypoint.ts": "**/entrypoints/",
  "*.entrypoint.svelte": "**/entrypoints/",
  "@(main).ts": "**/entrypoints/",
  // the one env read (src/config.ts), loaded by the entrypoint and passed down
  "@(config).ts": "@(src)/",
  "@(config).test.ts": "@(src)/",
});
