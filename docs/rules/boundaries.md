# Границы и слои

Слой выделяется по ответственности, а не по технологии (`bnd-02`). Ядро — `application` (сценарии)
и `domain` (модель); `infrastructure` — весь внешний контур: входящие адаптеры (`presentation`),
исходящие (`adapters`), фоновые драйверы (`workers`), тексты (`localization`), хранение
(`repositories`, `db`). Внутри `infrastructure` это соседние директории, а не отдельные слои:
`presentation` и `adapters` не импортируют друг друга (`bnd-01`) и встречаются в `application`.

## arch-bnd-01 — Зависимости идут только внутрь

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-boundaries (web, service); review (barrels, lib)
**Since:** 1.0.0

`infrastructure` зависит от `application`, `application` — от `domain`. Обратное направление
запрещено. Внутри `infrastructure` `presentation`, `adapters`, `workers` и `localization` — соседи;
`presentation` и `adapters` не импортируют друг друга. Общий текст — через `localization`, общий
технический код — через `infrastructure/shared`. Импорты между слоями — через баррель (`nam-04`).

Почему — иначе юс-кейс начинает зависеть от фреймворка или БД, и правило нельзя проверить без них.
Эталон — `xtc-toaster/packages/web/eslint.config.js` (`boundaries/dependencies`).

Исключения — нет.

## arch-bnd-02 — Слой — по ответственности, а не по технологии

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

`domain` — модель и инварианты, без I/O. `application` — сценарии над моделью. `infrastructure` —
внешний контур: `presentation` (UI и входящие адаптеры), `adapters` (исходящие), `workers` (фоновые
драйверы), `localization` (тексты), `shared` (общие помощники), `repositories` и `db` (хранение).
Слой без собственности не заводится «для симметрии»: в SPA без модели нет `domain`, в библиотеке без
UI нет `presentation`.

Почему — папка ради паттерна создаёт место, куда складывают что попало, и ломает критерий проверки.
Эталоны — `xtc-toaster/packages/web/src` (нет `domain`), `kanalveschaniya/src` (домен = контракты),
`xtc-toaster/packages/lib` (домен без UI).

Исключения — нет.

## arch-bnd-03 — domain и application без фреймворков и I/O

**Status:** draft
**Applies to:** all
**Enforced by:** no-restricted-imports (service, объявленные и закрытые пакеты); review
**Since:** 1.0.0

`domain` не имеет внешних рантайм-зависимостей: только свои файлы и type-only импорты чистых типов.
`application` не знает I/O, фреймворков и платформенных API: ни ORM, ни HTTP, ни UI-библиотек, ни
`node:*` / `Bun.*`. В `application` допустимы только `zod` и контракты workspace; новый пакет —
правка этого списка. Подпуть workspace-пакета объявляется в том же списке (`@scope/lib/domain`):
объявленный подпуть — баррель слоя; остальные подпути и путь внутрь объявленного запрещены. Пакет,
который `application` не импортирует вовсе, объявляется закрытым
(`closedApplicationPackages: ["@scope/lib"]`): запрещены и корень, и любой подпуть — живой подпуть
workspace-пакета резолвится в файл, и `boundaries` пропускает его мимо политики, поэтому запрет
проверяется по строке импорта.

Платформенные API — те же фреймворки, даже когда это глобал рантайма: `crypto`, `Date` и таймеры,
`performance`, `fetch`, `localStorage`, `window`. Нужен идентификатор или текущее время — в
`application` порт (`id.port.ts`, `clock.port.ts`), реализация — в `infrastructure`, выбор — в
`composition`. Параметр с дефолтом из платформы (`id = crypto.randomUUID()`) — не инъекция: сценарий
по-прежнему знает платформу, а тест идёт с настоящим источником; порт передаётся явно.

Почему — сценарии должны запускаться в тесте без БД, сети и браузера; глобал платформы в
`application` тащит туда среду, которую тест не выбирает.

Эталон — `xtc-toaster/packages/web/src/application/package.json` (только `@xtc-toaster/contract`).

Исключения — нет.

## arch-bnd-04 — Слой — пакет с одной публичной поверхностью

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-boundaries + eslint-plugin-import-x (web, service); review (lib)
**Since:** 1.0.0

Слой — директория (при необходимости — пакет workspace) с одним баррелем. Внутри `infrastructure` —
баррель у каждой суб-области (`presentation`, `adapters`, `workers`, `localization`, `shared`).
Снаружи импорт только через баррель слоя; глубокая механика импортов и баррелей директорий —
`nam-03`, `nam-04`.

Почему — публичная поверхность слоя должна быть обозримой, а перенос файла внутри слоя не должен
ломать потребителей.
Эталон — `xtc-toaster/packages/web/src/application/index.ts`,
`packages/web/src/infrastructure/index.ts`.

Исключения — композиция модулей внутри `application` — см. `nam-04`. Пакет профиля `lib`
упаковывает несколько слоёв и публикует по баррелю на слой (`exports`: `"./domain"`,
`"./infrastructure"`, корневого нет): подпуть равен имени слоя, а не файлу — `docs/profiles/lib.md`,
эталон `xtc-toaster/packages/lib/package.json`.

## arch-bnd-05 — Сборка — в `src/composition/`

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-boundaries (web) + review
**Since:** 1.0.0

Конкретные реализации выбираются только в `src/composition/`:

- один модуль на слой: `infrastructure.module.ts`, `application.module.ts`, `presentation.module.ts`;
  `presentation.module.ts` собирает часть `infrastructure` — `infrastructure/presentation`;
- `root.module.ts` — корневая сборка `composeApp(config)`; `index.ts` — только баррель;
- порядок фиксирован: infra → application → presentation;
- модуль — чистая функция `build<Layer>(inner, config)` → типизированный интерфейс модуля, без
  синглтонов и без I/O при импорте; сценарий, который модуль возвращает (отладочный — `bnd-08`),
  I/O при вызове делать может: запрет — на работу при импорте, а не на саму сборку; модулям можно
  импортировать все слои;
- слои не импортируют `composition/`;
- `main.ts` не выбирает реализации и не создаёт адаптеры: он вызывает `composeApp` — `bnd-08`.

Почему — одно место выбора реализаций; иначе `new` конкретного адаптера расползается по коду, а тесты
собирают другой граф, чем прод. Эталон — `xtc-toaster/packages/web/src/composition/`.

Исключения — если собирать нечего (служба из чистых функций), `composition/` сводится к
`root.module.ts`; пустые модули слоёв не заводятся. Деление модуля по фичам допустимо только внутри
`composition/` и только по границе фичи: один файл — одна фича, порядок infra → application →
presentation сохраняется.

## arch-bnd-06 — Входящие и исходящие адаптеры различаются

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Адаптер классифицируется по направлению управления:

- **входящий** — внешний мир вызывает нас: HTTP-роут, хендлер бота, CLI, UI-компонент; он знает
  юс-кейсы и вызывает их;
- **исходящий** — мы вызываем внешний мир: БД, Telegram API, файлы, очередь; он реализует порт и о
  юс-кейсах не знает.

Одна технология может оказаться с двух сторон, и её нельзя сваливать в одну папку. Внутри
`infrastructure` роли разведены: входящий адаптер — `infrastructure/presentation/`, исходящий —
`infrastructure/adapters/`. Направление видно и по имени: `.adapter.ts` — только исходящий, он
реализует порт. Входящий называется по роли: `handler` — что делать с событием
(`infrastructure/presentation/handlers/`), `transport` — жизненный цикл соединения
(`infrastructure/presentation/transport/`), `component` — UI. `transport` — не отдельный процесс и
не адаптер: он держит соединение и передаёт события хендлеру. `worker` — отдельная роль: живёт в
`infrastructure/workers/`, вызывает юс-кейсы, порт не реализует; это не адаптер. Почему — одна
технология в двух ролях: смешение прячет направление вызова, и границу нельзя проверить ни глазом, ни
линтером. Если компонент вызывает юс-кейс, он входящий по определению — даже если говорит по Telegram
API. Компонент, который одновременно реализует порт и вызывает юс-кейсы, делится на два: адаптер и
драйвер. Эталон — `kanalveschaniya/src/infrastructure/presentation/transport/telegram.transport.ts`
против `src/infrastructure/adapters/telegram-channel-cache.adapter.ts` (исходящий): оба Telegram,
разные роли.

Исключения — нет.

## arch-bnd-07 — Критерий «юс-кейс или presentation»

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Правило принадлежит `application`, если оно нужно серверу или другому клиенту либо меняет артефакт
(файл, картинку, состояние домена). Правило только показа и управления (подписи, порядок каналов,
playhead, жест мышью) — `infrastructure/presentation`. Фильтрация, сортировка, валидация ввода и
форматирование для показа — `infrastructure/presentation`, даже если считаются по доменным данным;
запись результата — `application`.

Почему — общий критерий вместо спора о каждом файле; без него UI-правила утекают в юс-кейсы и
наоборот. Эталон — `xtc-toaster/packages/web/AGENTS.md` («Юс-кейс или хук»).

Исключения — нет.

## arch-bnd-08 — `entrypoints` — единственный вход

**Status:** draft
**Applies to:** web, service
**Enforced by:** eslint-plugin-boundaries (web); review (service)
**Since:** 1.1.0

`entrypoints` — единственный вход в процесс: импортирует `composition` и баррели `infrastructure` и
`application`, а сам не импортируется никем. `main.ts` живёт **только** в `entrypoints/` (web и
service); других мест нет. Здесь читается конфиг, вызывается `composeApp(config)` и начинается
lifecycle.

В `entrypoints/` — только файлы входа (`main.ts`, отладочный вход) и вызовы: конфиг,
`composeApp(config)`, `applyDebug`, сигналы, exit code. Логики, выбора реализаций и общих помощников
здесь нет: она уходит в слой по ответственности — сборка и отладочный сценарий в `composition/`
(`debug.module.ts`), правило домена в `application`, показ в `infrastructure/presentation`.
Импортировать можно `composition`, баррели `infrastructure` и `application`, `config`
и платформенные API; глубокие пути и конкретные адаптеры — нельзя. `entrypoints` не импортирует
никто.

Почему — вход в приложение один и виден: иначе старт расползается по слоям, а слои начинают знать
про платформу. Эталон — `xtc-toaster/packages/web/eslint.config.js` (`boundaries/dependencies`,
элемент `entrypoints`).

Исключения — нет.
