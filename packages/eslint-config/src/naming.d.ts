/** `kebab-case[@variant]` — the base of every file name. */
export const KEBAB: string;
/** Known scopes without the final `.ts` / `.svelte` (`add-key.use-case`). */
export const SCOPES: readonly string[];
/** `KEBAB` restricted to a known scope. */
export const SCOPED: string;
/** `domain/` names: a concept, `*.test` or `index`. */
export const DOMAIN_NAME: string;
/** Global allowlist: a scoped name, `index`, `main`, `config`, `config.test`. */
export const ANY_NAME: string;
/** Scope glob → directories it may live in. */
export const SCOPE_DIRS: Readonly<Record<string, string>>;