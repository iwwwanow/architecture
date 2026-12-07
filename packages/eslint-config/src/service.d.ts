import type { Linter } from "eslint";

/**
 * Options of the `service` profile. Every field has a default, so `service()` works with no arguments.
 */
export interface ServiceConfigOptions {
  /** Project root (where `src/` lives); defaults to `process.cwd()`. */
  root?: string;
  /** tsconfig path relative to `root`; defaults to `tsconfig.json`. */
  tsconfig?: string;
  /** Workspace contracts `application` may import besides `zod`; everything else is outer-layer only. */
  applicationPackages?: string[];
  /** tsconfig path aliases that point inside the project; treated as internal. */
  aliases?: string[];
  /** Overrides `import-x/internal-regex` derived from `aliases`. */
  internalRegex?: string;
  /** Extra global ignores; defaults to `dist/**`. */
  ignores?: string[];
  /** Extra `check-file/folder-match-with-fex` entries or overrides of the defaults. */
  scopeDirs?: Record<string, string>;
  /** Extra `check-file/filename-naming-convention` patterns for directories that name files by role. */
  namingOverrides?: Record<string, string>;
}

/** Flat ESLint config for the service profile: layer direction, sub-areas, file names and scopes. */
export function service(options?: ServiceConfigOptions): Linter.Config[];