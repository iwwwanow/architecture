import type { Linter } from "eslint";

/**
 * Options of the `web` profile. Every field has a default, so `web()` works with no arguments.
 */
export interface WebConfigOptions {
  /** Project root (where `src/` lives); defaults to `process.cwd()`. */
  root?: string;
  /** tsconfig path relative to `root`; defaults to `tsconfig.json`. */
  tsconfig?: string;
  /** External packages `application` may import besides the profile's own allowances; default `[]`. */
  applicationPackages?: string[];
  /** tsconfig path aliases that point inside the project (`web/*`); treated as internal. */
  aliases?: string[];
  /** Overrides `import-x/internal-regex` derived from `aliases`. */
  internalRegex?: string;
  /** Package subpaths allowed by `import-x/no-internal-modules`. */
  deepImports?: string[];
  /** Extra global ignores; defaults to `dist/**`. */
  ignores?: string[];
  /** Extra `check-file/folder-match-with-fex` entries or overrides of the defaults. */
  scopeDirs?: Record<string, string>;
  /** Extra `check-file/filename-naming-convention` patterns for directories that name files by role. */
  namingOverrides?: Record<string, string>;
}

/** Flat ESLint config for the web profile: layer boundaries, barrels, file names and scopes. */
export function web(options?: WebConfigOptions): Linter.Config[];