# Имена и структура

## arch-nam-01 — `kebab-case.scope.ext`

**Status:** draft
**Applies to:** web, service
**Enforced by:** eslint-plugin-check-file (web); review (service)
**Since:** 1.0.0

Имя файла — `kebab-case.scope.ext`, где скоуп говорит, что это за файл. Список скоупов закрытый:
неизвестный скоуп — ошибка, а не пропуск. Каждый скоуп привязан к директории: `entity` →
`application/entities/`, `use-case` → `application/use-cases/**` (вложенность по областям), `port` →
`application/ports/`, `repository` → `application/repositories/` и `infrastructure/repositories/`,
`store` (хранилище одного адаптера, `uc-05`) → `infrastructure/repositories/`, `store.svelte` →
`infrastructure/presentation/state/`, `adapter` → `infrastructure/adapters/`, `helper` →
`infrastructure/shared/`, `worker` → `infrastructure/workers/`, `db` → `infrastructure/db/`,
`schema` → `infrastructure/db/schema/`, `localization` → `infrastructure/localization/` (тексты и
загрузчик `t.localization.ts`) и `application/localization/` (реестр ключей и контракт сообщения
`{ key, params }`),
`mapper` → `application/mappers/`, `util` → `application/shared/`, `infrastructure/presentation/**`
и `infrastructure/db/utils/`, `module` → `composition/`, `context` →
`infrastructure/presentation/state/`, `hook` → `infrastructure/presentation/hooks/`, `component` →
`infrastructure/presentation/components/**`, `layout` → `infrastructure/presentation/layouts/`,
`handler` → `infrastructure/presentation/handlers/`, `transport` →
`infrastructure/presentation/transport/`, `entrypoint` → `entrypoints/`.

Скоуп расширяется суффиксом, а не новым словом: `.test` — тест рядом с проверяемым файлом, имя
повторяет имя файла (`move-nodes.use-case.test.ts`, `telegram-resource-refs.store.test.ts`); в
`domain/` тест — `<name>.test.ts` (`block-reason.test.ts`), у конфига — `config.test.ts`. `.svelte` —
файл с реактивностью фреймворка (`store.svelte`, `hook.svelte`, `repository.svelte` — только в
`infrastructure/repositories/`). Компоненты графа называются по роли внутри своей директории:
`*-node.component.svelte` в `infrastructure/presentation/components/nodes/`,
`*-panel.component.svelte` в `infrastructure/presentation/components/panels/`.

Почему — скоуп и дерево проверяют друг друга: файл знает свою роль, директория — свой набор ролей.
Эталон — `iwwwanow_architecture/packages/eslint-config/src/naming.js` (`SCOPES`, `SCOPE_DIRS`);
покрывает web, service-скоупы пока держатся на ревью. Закрытый список скоупов — свойство профиля
`web` и `service`; lib живёт по роли файла, без скоупа (`docs/profiles/lib.md`).

Исключения — `index.ts` в любой директории; `main.ts` — в `entrypoints/` (web и service);
`config.ts` и `config.test.ts` — в корне `src` (web и service);
`root.module.ts` — в `composition/`; файлы `domain/` называются по понятию без скоупа
(`queue.ts`, `block-reason.ts`, `resource.ts`) — слой уже задан директорией, скоуп повторял бы имя
модели. Загрузчик `t.localization.ts` проверяет линтер, файл локали `<lang>.localization.json` —
тест локализации (`txt-01`).

## arch-nam-02 — Тесты

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Unit-тест лежит рядом с кодом: `<name>.test.ts` — имя повторяет имя проверяемого файла. У юс-кейса —
один файл теста рядом: `<name>.use-case.test.ts`; общий сценарий проверяется через фейки портов
(`tst-04`), а не через реальный адаптер.

Интеграционный тест границы (реальный сервер, БД, файлы) — в `tests/` проекта, и имя там называет
проверяемое, а не файл: `<граница|тема>.test.ts` (`server.test.ts`, `degas.test.ts`). Тест проверяет
границу или тему — повторять имя модуля нечего: у границы нет одного файла.

Почему — при чтении кода видно, что он покрыт; интеграционный шум не смешивается с unit, а имя
интеграционного теста говорит, какую границу он держит.

Эталоны — `xtc-toaster/packages/web/src/application/use-cases/*/*.test.ts`,
`xtc-toaster/packages/server/tests/server.test.ts`.

Исключения — общий код интеграционных тестов — `tests/harness.ts` или `<name>.helper.ts` в `tests/`;
другой общий файл — повод перенести его в `application/shared` или `infrastructure/shared`.

## arch-nam-03 — Баррель на директорию

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-import-x (web, service)
**Since:** 1.0.0

Директория с публичной поверхностью имеет `index.ts`. Компонент — default-экспорт, поэтому в барреле
он реэкспортируется явно: `export { default as X } from "./x.component.svelte";`. `export *` для
default-экспортов не работает. Импорт снаружи директории идёт через неё (`../shared`), а не файлом
внутри (`../shared/link.util`).

Почему — у директории одна дверь; иначе импорты зависят от её внутренней раскладки.
Эталон — `xtc-toaster/packages/web/src/infrastructure/presentation/components/index.ts`.

Исключения — нет.

## arch-nam-04 — Импорты между слоями — через баррели

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-import-x (web, service — баррели, глубина),
`no-restricted-imports` (web; service с алиасами — относительные пути через границу слоя)
**Since:** 1.0.0

Между слоями импорт идёт через баррель слоя; внутри слоя — через баррель директории
(`application/entities`, `application/shared`, `infrastructure/presentation`). Баррель самого слоя
внутри слоя не используется — он замкнул бы цикл; баррель директории — можно, это другая дверь.
Глубокий путь внутри слоя (`../shared/run-graph.util`) запрещён: иначе перенос файла ломает
потребителей, а `index.ts` директории остаётся мёртвым. Глубокие относительные пути через границу
слоя запрещены.

В `web` и `service` баррель слоя доступен tsconfig-алиасом (`web/application`, `server/application`),
и межслойный импорт идёт им — и в коде, и в тестах; внутри слоя путь остаётся относительным. Тесты
подчиняются тем же правилам, что и код: отдельного тестового исключения нет.

Почему — границу видно в импорте, а перенос файла внутри слоя не ломает потребителей. Один стиль на
код и тесты — не приходится помнить, где какой. Эталон —
`iwwwanow_architecture/packages/eslint-config/src/web.js` и `service.js`
(`import-x/no-internal-modules`, `no-restricted-imports`), `xtc-toaster/packages/web/eslint.config.js`
и `packages/server/eslint.config.js` (алиасы `web/*`, `server/*`).

Исключения — нет.

## arch-nam-05 — Один модуль — одна ответственность

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Один модуль — одна роль: сценарий, сущность, порт, store или отображение. Смешение ролей — сигнал
делить по ответственности, а не по строкам: границы деления — сценарий, сущность, порт, а не «часть
1 / часть 2». Ориентир по размеру — около 400 строк: больше — повод проверить роли, а не резать файл
механически.

Почему — большой файл скрывает несколько ролей и обрастает исключениями; деление по строкам создаёт
связность без границы. Эталон — `xtc-toaster/packages/web/src/infrastructure/presentation/state/`: стор на роль
(`flow`, `history`, `render`, `export`) вместо одного `editor.store.svelte.ts` (был 1095 строк).

Исключения — нет.

## arch-nam-06 — Маппер переводит одну пару форматов

**Status:** draft
**Applies to:** web, service
**Enforced by:** review
**Since:** 1.8.0

Маппер (`*.mapper.ts`) переводит одну пару форматов: один класс на пару, направления — публичные
статические методы (`FlowMapper.toFlow`, `FlowMapper.toGraph`, `ScopeMapper.of`), шаги, нужные только
мапперу, — приватные статики. Экземпляр не заводится: у маппера нет ни состояния, ни зависимостей.
Чистый алгоритм над моделью (раскладка, обход) — `application/shared/*.util.ts`, даже если зовёт его
один маппер; предикат самой модели (`isFixed`, `isInstance`) — в `application/entities/` рядом с типом.
Второе отношение — второй маппер, а не второй набор методов.

Почему — пара форматов читается как одна поверхность, а приватные шаги не утекают в баррель; при этом
ни алгоритм, ни предикат не прячутся в «маппинг». Решение принято 08.12.2026 при разборе одного файла,
где жили раскладка, перевод, проверочный scope и предикат узла: разнесли по ролям, а не по строкам.
Эталоны — `xtc-toaster/packages/web/src/application/mappers/flow.mapper.ts` (Flow ↔ тост),
`xtc-toaster/packages/web/src/application/mappers/scope.mapper.ts` (уровень → целый тост для проверки),
`xtc-toaster/packages/web/src/application/shared/layout.util.ts` (раскладка).

Исключения — нет.

## arch-nam-07 — Компонент — разметка, хук — поведение

**Status:** draft
**Applies to:** web
**Enforced by:** review
**Since:** 1.8.0

`*.component.svelte` — разметка: пропсы, дети, `bind:` и подписки на события. Данные и обработчики
собирает парный хук (`*.hook.svelte.ts`; `*.hook.ts`, если рун нет), компонент получает их одним
инстансом и отдаёт фреймворку spread-ом: `const editor = useEditor(session)`,
`<SvelteFlow {...editor.flow}>`. Состояние, которое разметка читает и связывает обратно (`bind:zone`,
`bind:this`), — `$state`-поля класса хука, а не поля объектного литерала: литерал теряет реактивность
молча, и видно это только в браузере.

Хук делится по роли, а не по строкам: canvas, drop, drag, connections. Регистрация компонентов
(`nodeTypes`, `edgeTypes`) остаётся в компоненте — это разметка, а не поведение.

Почему — компонент на несколько сотен строк прячет и разметку, и жесты; по хукам роли видно, что где
меняется, и жест проверяется отдельно от вёрстки. Решение принято 08.12.2026 на `editor.component.svelte`
(362 строки → 53): логика уехала в `hooks/`, разметка осталась. Эталоны —
`xtc-toaster/packages/web/src/infrastructure/presentation/components/editor.component.svelte` и
`xtc-toaster/packages/web/src/infrastructure/presentation/hooks/editor.hook.svelte.ts`.

Исключения — компонент без поведения (только пропсы и разметка) хука не заводит: правило про
разделение ролей, а не про обязательный парный файл.
