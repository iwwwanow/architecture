# 2026-12-07 — service-конфиг ESLint и переезды проектов

## Откуда пришло

После перехода на `infrastructure` как внешний контур (`docs/diary/2026-12-07_infrastructure-contour-and-kanal-migration.md`)
пакет `@iwwwanow/eslint-config` оставался web-only: `naming.js` уже знал
`infrastructure/presentation`, но отдельного service-конфига не было. Задача: выпустить
`./service`, подключить его в `kanalveschaniya`, затем в `xtc-toaster` (web и server), обновить
версию плейбука в `AGENTS.md` проектов.

## Что сделано

**`iwwwanow_architecture` — `@iwwwanow/eslint-config@1.3.1`**

- Добавлен экспорт `./service`: слои `entrypoints → composition → application → domain →
  infrastructure`; `entrypoints` ходит в баррели `composition`/`application`/`infrastructure`;
  `infrastructure → application → domain`; `application` импортирует `zod` и контракты workspace.
- `src/domain/**` назван по понятию (`DOMAIN_NAME`), тесты — `*.test.ts`.
- Исправлен латентный баг `check-file`: правило проверяет **все** совпавшие паттерны, поэтому
  override и глобальный allowlist не должны пересекаться. Переопределения вынесены в отдельные
  config-блоки, глобальный блок игнорирует их директории. Это же исправлено в `web`.
- `svelte` стал optional peer: service-проекту он не нужен.
- `v1.3.1` — только пути эталонов после переезда `xtc-toaster` (см. ниже).

**`kanalveschaniya` — ветка `refactor/infrastructure-contour`**

- Контракт сообщения переехал из `application/notification.ts` в
  `application/shared/notification.util.ts` (`nam-01`); импорты обновлены. Вход вызывает
  `loadConfig(process.env)` и импортирует `BlockReason` из барреля `application`; схема БД читает
  `QueueStatus` из барреля `domain` (`bnd-08`, `bnd-01`).
- Подключён `@iwwwanow/eslint-config/service` (`eslint.config.js`), добавлен `lint`-скрипт и шаг
  `Lint` в CI. `AGENTS.md`: плейбук `v1.3.1`, профиль `service`; отступление `arch-tst-01` снято,
  известный долг (`nam-02`/`tst-04`, `rel-05`) записан отдельно.
- Локально: lint, typecheck, 80 тестов — зелёные. CI на ветке не запускается: workflow только для
  `master`/`beta`.

**`xtc-toaster/packages/web` — ветка `feat/eslint-config`**

- `src/presentation/` → `src/infrastructure/presentation/`, `localization` → отдельная
  `src/infrastructure/localization/`; 91 файл, импорты пересчитаны.
- `localization.util.ts` → `t.localization.ts` (`txt-01`), баррель `presentation` больше не
  реэкспортирует локализацию; `entrypoints` импортирует `web/infrastructure`, путь
  `web/presentation` из `tsconfig` убран.
- Линтер `1.3.1`; `AGENTS.md` — `v1.3.1`. Lint, svelte-check, 331 тест — зелёные.

**`xtc-toaster/packages/server` — та же ветка**

- Подключён `service`-конфиг `1.3.1`, lint-скрипт; имена и баррели приведены к профилю:
  `application/use-cases/*.use-case.ts`, `application/shared/run-graph.util.ts`,
  `infrastructure/{handlers,transport,repositories,workers}`, `render-queue.worker.ts`,
  `render.worker.ts`, `*.repository.ts`.
- `node:path` убран из `application` (путь кадра собирается строкой); импорты между слоями идут
  через баррели.
- `@types/bun` перенесён в `dependencies`: `ws` импортирует типы Bun из исходников, а
  `no-extraneous-dependencies` с `includeTypes` считает devDependency нарушением. Локальный
  TypeScript — `6.0.3`, иначе `typescript-eslint` отказывается работать с корневым TS 7.
- Lint, typecheck, 132 теста — зелёные. Семантические отступления записаны в
  `packages/server/AGENTS.md`: `bnd-03` (рендер из lib в `application`), `bnd-05`/`bnd-08` (нет
  `composition/`, вход `src/index.ts`), `uc-01` (функции вместо классов), `rel-01`, `rel-02/03/08`.

## Проверки

```
# iwwwanow_architecture
bun run check         # ok, 49 правил
bun test              # 34 pass
bun run check:etalons # ok, 52 пути

# kanalveschaniya
bun run lint          # ok
bun run typecheck     # ok
bun test              # 80 pass

# xtc-toaster
bun run lint          # web + server, ok
bun run typecheck     # все пакеты, ok
bun test packages/web    # 331 pass
bun test packages/server # 132 pass
# CI feat/eslint-config — зелёный (typecheck, lint, test)
```

Полный `bun test` в корне `xtc-toaster` падает на 24 vendor-тестах `lib-native` (skia,
`fetch() URL is invalid`) — они не связаны с изменениями; CI использует свой Docker-гейт и зелёный.

## Ключевые решения

- **Service-конфиг проверяет направление слоёв, имена и пакеты; суб-области `infrastructure`
  остаются на review.** `boundaries` видит `infrastructure` одним элементом; запрет импортов
  `presentation ↔ adapters` машинно не выражен (`bnd-01`).
- **Naming override — отдельный config-блок.** `check-file` не «первое совпадение», а «все
  совпадения»: если оставить глобальный `src/**/*` и override в одном объекте, глобальный паттерн
  отклонит файл. Это была скрытая ошибка и в web-конфиге.
- **Серверу разрешён `@xtc-toaster/lib` в `application` явно, через `applicationPackages`, а не
  молчаливым исключением.** Это долг, записанный в `AGENTS.md`, а не новое правило.
- **`@types/bun` в `dependencies`** — вынужденно из-за type-only импортов Bun в исходниках; на
  runtime не влияет.
- **Версии:** `v1.3.0` — service-конфиг, `v1.3.1` — исправление путей эталонов. Проекты и
  `AGENTS.md` переведены на `1.3.1`.

## Подводные камни

- **semantic-release и `!`.** Диапазон с `feat(rules)!` дал `v1.2.0` (minor), а не major; коммит с
  `!` даже не попал в changelog. Полагаться на `!` для версии релиза нельзя.
- **Механический перенос импортов.** Первый скрипт сравнивал абсолютный путь с относительным
  `src/presentation` и добавил `../` всем импортам; пришлось восстановить файлы из `HEAD` и
  резолвить старый путь абсолютным. Второй нюанс — внутренние директории (`components/controls`):
  проверять надо разрешённый путь, а не первый сегмент.
- **Локальный `bun install`** для GitHub Packages требует
  `NODE_AUTH_TOKEN=$(gh auth token) bun install`; в CI токен даёт `GITHUB_TOKEN`.
- **CI на ветках.** `xtc-toaster` гоняет проверки на любой ветке; `kanalveschaniya` — только
  `master`/`beta`, поэтому lint-гейт там проверится лишь после мерджа.
- **Ветки не влиты.** `kanalveschaniya@refactor/infrastructure-contour` и
  `xtc-toaster@feat/eslint-config` запушены, но в `master` не смерджены.
- **`web.js` хранит мёртвый элемент `presentation`.** После переезда он не матчится; на проверки не
  влияет, но конфиг описывает старую модель.

## Остаток

- Влить `refactor/infrastructure-contour` в `master` kanalveschaniya — включит lint-гейт в CI.
- Влить `feat/eslint-config` в `master` xtc-toaster — выпустит web/server с новым layout.
- Рефакторинг `packages/server` под service: `domain`/порты, `composition/`, `entrypoints/main.ts`,
  `config.ts`, логгер и health; после — снять отступления из `AGENTS.md`.
- `kanalveschaniya`: тесты юс-кейсов на фейки, таймауты `rel-05`.
- Убрать мёртвый `presentation` из `web.js` и выпустить патч.
