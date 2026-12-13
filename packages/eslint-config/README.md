# @iwwwanow/eslint-config

Машинные проверки плейбука [`iwwwanow/architecture`](https://github.com/iwwwanow/architecture) для
профиля `web`. Версия пакета совпадает с тегом плейбука: проект, прибитый к v1.2.3, ставит конфиг
1.2.3.

Проверяет: направление зависимостей между слоями и импорты через `index.ts`
(`arch-bnd-01/04/05/08`), имена файлов и скоупов (`arch-nam-01`), импорты только объявленных
пакетов (`arch-bnd-03`), стиль импорта типов — отдельным `import type { A }`, а не inline `type` в
импорте значений (`import-x/consistent-type-specifier-style`, `eslint --fix` переписывает сам).

## Установка

Пакет публикуется в GitHub Packages. Реестр требует токен даже для публичных пакетов — нужен
`read:packages` (classic PAT или `GITHUB_TOKEN` в Actions).

```ini
# .npmrc
@iwwwanow:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
export NODE_AUTH_TOKEN=<classic PAT с read:packages>   # локально или в CI
bun add -d @iwwwanow/eslint-config eslint svelte typescript
```

## Использование

`eslint.config.js` проекта:

```js
import { web } from "@iwwwanow/eslint-config/web";

export default web({
  root: import.meta.dirname,
  applicationPackages: ["@my-scope/contract"],
  aliases: ["web/*"],
});
```

`root` можно не указывать — тогда берётся `process.cwd()`, но `import.meta.dirname` надёжнее:
`eslint` может запускаться из корня монорепозитория.

## Опции

| Опция | По умолчанию | Что делает |
|---|---|---|
| `root` | `process.cwd()` | корень проекта, где лежит `src/` |
| `tsconfig` | `tsconfig.json` | путь к tsconfig относительно `root` (для резолвера) |
| `applicationPackages` | `[]` | внешние пакеты, которые может импортировать `application`; остальное — только из `presentation`/`infrastructure`/тестов. Подпуть (`@scope/lib/domain`) закрывает остальные подпути пакета для `application` |
| `closedApplicationPackages` | `[]` | пакеты, которые `application` не импортирует вовсе: банится и корень, и любой подпуть (`@scope/lib`). Для workspace-пакетов, чьи живые подпути `boundaries` резолвит в файл и пропускает мимо политики |
| `aliases` | `[]` | path-алиасы tsconfig внутрь проекта (`web/*`): считаются внутренними и доступны на любую глубину |
| `internalRegex` | из `aliases` | переопределяет `import-x/internal-regex` |
| `deepImports` | `[]` | дополнительные подпути пакетов для `import-x/no-internal-modules`; `svelte/*` и стили разрешены всегда |
| `ignores` | `[]` | дополнение к `dist/**` |
| `scopeDirs` | из профиля | дополнение/переопределение `check-file/folder-match-with-fex` |
| `namingOverrides` | `{}` | дополнение `check-file/filename-naming-convention` для директорий со своим именованием |

Скоупы и раскладку можно импортировать отдельно, чтобы сослаться на них в документации проекта:

```js
import { SCOPES, SCOPE_DIRS } from "@iwwwanow/eslint-config/naming";
```

## Релиз

Пакет выпускается из `iwwwanow/architecture` тем же semantic-release, что и плейбук: коммит в
`master` → тег → публикация в GitHub Packages. Версия в `package.json` руками не правится.
