# Границы и слои

Слой выделяется по ответственности, а не по технологии. Минимальный набор — правила (`application`)
и доставка/хранение (`infrastructure`); `domain` появляется при реальной модели, `presentation` —
везде, где есть UI или входящий адаптер.

## arch-bnd-01 — Зависимости идут только внутрь

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-boundaries (web); review (service, lib)
**Since:** 1.0.0

`presentation` и `infrastructure` зависят от `application`, `application` — от `domain`. Обратное
направление и импорты между соседними слоями запрещены. Между слоями — только через баррель слоя.

Почему — иначе юс-кейс начинает зависеть от фреймворка или БД, и правило нельзя проверить без них.
Эталон — `xtc-toaster/packages/web/eslint.config.js` (`boundaries/dependencies`).

Исключения — нет.

## arch-bnd-02 — Слой — по ответственности, а не по технологии

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

`domain` — модель и инварианты, без I/O. `application` — сценарии над моделью. `infrastructure` —
адаптеры и хранилища. `presentation` — UI и входящие адаптеры. Слой без собственности не заводится
«для симметрии»: в SPA без модели нет `domain`, в библиотеке без UI нет `presentation`.

Почему — папка ради паттерна создаёт место, куда складывают что попало, и ломает критерий проверки.
Эталоны — `xtc-toaster/packages/web/src` (нет `domain`), `kanalveschaniya/src` (домен = контракты),
`xtc-toaster/packages/lib` (домен без UI).

Исключения — нет.

## arch-bnd-03 — domain и application без фреймворков и I/O

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

`domain` не имеет внешних рантайм-зависимостей: только свои файлы и type-only импорты чистых типов.
`application` не знает I/O, фреймворков и платформенных API: ни ORM, ни HTTP, ни UI-библиотек, ни
`node:*` / `Bun.*`. Чистые библиотеки данных и валидации (`zod`, общий контракт) допустимы.

Почему — сценарии должны запускаться в тесте без БД, сети и браузера.
Эталон — `xtc-toaster/packages/web/src/application/package.json` (только `@xtc-toaster/contract`).

Исключения — нет.

## arch-bnd-04 — Слой — пакет с одной публичной поверхностью

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-boundaries + eslint-plugin-import-x (web); review (service, lib)
**Since:** 1.0.0

Слой — директория (при необходимости — пакет workspace) с одним баррелем. Снаружи импорт только
через него; глубокая механика импортов и баррелей директорий — `nam-03`, `nam-04`.

Почему — публичная поверхность слоя должна быть обозримой, а перенос файла внутри слоя не должен
ломать потребителей.
Эталон — `xtc-toaster/packages/web/src/application/index.ts`,
`packages/web/src/infrastructure/index.ts`.

Исключения — композиция модулей внутри `application` — см. `nam-04`.

## arch-bnd-05 — Сборка — в `src/composition/`

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-boundaries (web) + review
**Since:** 1.0.0

Конкретные реализации выбираются только в `src/composition/`:

- один модуль на слой: `infrastructure.module.ts`, `application.module.ts`, `presentation.module.ts`;
- `root.module.ts` — корневая сборка `composeApp(config)`; `index.ts` — только баррель;
- порядок фиксирован: infra → application → presentation;
- модуль — чистая функция `build<Layer>(inner, config)` → типизированный интерфейс модуля, без
  синглтонов и сайд-эффектов при импорте; модулям можно импортировать все слои;
- слои не импортируют `composition/`;
- `main.ts` читает конфиг, вызывает `composeApp()` и владеет lifecycle, сигналами и exit code.

Почему — одно место выбора реализаций; иначе `new` конкретного адаптера расползается по коду, а тесты
собирают другой граф, чем прод. Эталон — `xtc-toaster/packages/web/src/composition/`.

Исключения — если собирать нечего (служба из чистых функций), `composition/` сводится к
`root.module.ts`; пустые модули слоёв не заводятся. Деление модуля по фичам допустимо только внутри
`composition/` и только когда файл перестал читаться.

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

Одна технология может оказаться с двух сторон, и её нельзя сваливать в одну папку. Направление
видно и по имени: `.adapter.ts` — только исходящий, он реализует порт. Входящий адаптер живёт в
`presentation/` и называется по роли: `handler` — что делать с событием (`presentation/handlers/`),
`transport` — жизненный цикл соединения (`presentation/transport/`), `component` — UI. `transport` —
не отдельный процесс и не адаптер: он держит соединение и передаёт события хендлеру. Почему — одна
технология в двух ролях: смешение прячет направление вызова, и границу нельзя проверить ни глазом, ни
линтером. Если компонент вызывает юс-кейс, он входящий по определению — даже если говорит по Telegram
API. Компонент, который одновременно реализует порт и вызывает юс-кейсы, делится на два: адаптер и
драйвер. Эталон — `kanalveschaniya/src/presentation/transport/telegram.transport.ts` (входящий)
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
playhead, жест мышью) — `presentation`.

Почему — общий критерий вместо спора о каждом файле; без него UI-правила утекают в юс-кейсы и
наоборот. Эталон — `xtc-toaster/packages/web/AGENTS.md` («Юс-кейс или хук»).

Исключения — нет.

## arch-bnd-08 — `entrypoints` — единственный вход

**Status:** draft
**Applies to:** web, service
**Enforced by:** eslint-plugin-boundaries (web); review (service)
**Since:** 1.1.0

`entrypoints` — единственный вход в процесс: импортирует `composition` и слои через баррели, а сам не
импортируется никем. `main.ts` живёт **только** в `entrypoints/` (web и service); других мест нет.
Здесь читается конфиг, вызывается `composeApp(config)` и начинается lifecycle.

В `entrypoints/` — только файлы входа (`main.ts`, отладочный вход): конфиг, `composeApp`, сигналы,
exit code. Логики, выбора реализаций и общих помощников здесь нет — они уходят в `composition/` или
`application`. Импортировать можно `composition`, баррели слоёв, `config` и платформенные API;
глубокие пути и конкретные адаптеры — нельзя. `entrypoints` не импортирует никто.

Почему — вход в приложение один и виден: иначе старт расползается по слоям, а слои начинают знать
про платформу. Эталон — `xtc-toaster/packages/web/eslint.config.js` (`boundaries/dependencies`,
элемент `entrypoints`).

Исключения — нет.
