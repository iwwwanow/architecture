# Ревью плейбука: принцип и раскладка работ

Разбор внешнего ревью от 06.12. Главный принцип: плейбук первичен, эталоны подтягиваются под него,
а не наоборот. Реально соответствует правилам только `xtc-toaster` (`packages/web`,
ветка `refactor/architecture`); `kanalveschaniya` и `packages/server` — известный долг: проект
старше плейбука, приоритетом не является, его несоответствия не аргумент против правил.
Часть замечаний ревью — туду в эти два репозитория (записаны в их бэклоги), часть — пробелы
документации здесь. Ещё часть ревью неверна: путь эталона в uc-03
(`connect-link.use-case.test.ts`) существует; упоминаний `excurtion` было два — эталон в rel-01
и список в `scope.md`.

## A. Правила: формулировки и эталоны (`docs/rules/`)

- **uc-01** — остаётся `execute` везде; фабрики в `kanalveschaniya` — долг. Нужен service-эталон на
  классе: `xtc-toaster/packages/server` после рефакторинга.
- **uc-04** — убрать «это записанное отступление»: порты в `domain` — долг, а не образец.
- **uc-07** — добавить явно: артефакт стадии (файл, кэш) манипулируется через порт, не напрямую.
- **uc-05 / sta-05** — persist — это репозиторий (данные домена), а не порт: в sta-05 заменить
  «persist-порт» на «persist-репозиторий».
- **nam-01** — привести к эталонному конфигу `xtc-toaster`: приоритет у конфига (process.md),
  правило описывает `SCOPES`/`SCOPE_DIRS` (варианты `.svelte`, `.test`, `context`, `hook.svelte`,
  `*-node.component`); исключения: `index.ts` — в любой директории, `main.ts` — в `entrypoints/`
  (web) и корне `src/` (service).
- **nam-05** — порог про логику деления, не про общий размер: файл `editor.store.svelte.ts`
  (1095 строк) дробится в `xtc-toaster`, эталон меняется после этого.
- **sta-02** — сослаться на sta-01 как на определение владельца.
- **sta-03** — `Applies to: web` (пропсы и `bind` — только UI).
- **bnd-04 / nam-04** — исключение про цикл `application` оставить в nam-04, из bnd-04 сослаться.
- **doc-03 / doc-04** — убрать пересказ `process.md`, оставить ссылку.
- **ver-03** — переписать: до 1.0 breaking допустим свободно и **не** маркируется
  `!`/`BREAKING CHANGE`, потому что анализатор сразу выпустит 1.0.0; формат данных версионируется
  отдельно.
- **txt-01** — правило остаётся, в `xtc-toaster/packages/web` заводится localization и становится
  web-эталоном.
- **rel-01** — без строки про отступление: `kanalveschaniya` приводится к `loadConfig(env)`.
- **rel-01 эталон** — убрать `excurtion-aggregator-proto`.
- **db-02** — путь поправить: `kanalveschaniya/docs/agents/planning.md` (при переезде
  документации — `docs/planning.md`).

## B. Профили и новое правило

- **web-профиль** — добавить группу `txt`.
- **service/lib** — добавить группу `sta`; `sta-03` остаётся только за `web`.
- **Новое правило bnd-08 — слой `entrypoints`**: что слой может импортировать (composition и
  слои), кому нельзя импортировать его; `main.ts` живёт в `entrypoints/` (web) и в корне `src/`
  (service).
- **Конфиг в web**: `src/config.ts` в корне, `loadConfig(import.meta.env)` вызывается в
  `entrypoints/main.ts`, передаётся в `composeApp(config)`; границы запрещают импорт `config`
  вне entrypoints.
- **rel для web/lib**: `rel-05` (классификация ошибок) сделать общим с web-формулировкой; добавить
  web-правило про один канал ошибок UI и запрет `console.*` в `application`/`presentation`.
- **scope.md** — убрать `excurtion-aggregator` из списка проектов.

## C. Проверки и скрипты

- **C-1** — `## arch-…`-заголовок, не прошедший `HEADING_RE`, делать ошибкой, а не тишиной.
- **C-2** — проверять `Status` ↔ `Since` (`proposed` → `—`, принятое → версия).
- **C-3** — проверка путей эталонов: локальный скрипт (`bun run check:etalons`, читает
  `~/Projects/<project>`), в CI не выполняется — там эталонных репозиториев нет.
- **C-4** — сверять списки групп в `profiles/*.md` с `Applies to` правил.
- **C-5** — у `deprecated` требовать причину и замену; проверять сквозную нумерацию группы.
- **C-6** — починить распознавание вложенных код-блоков в проверке ссылок (низкий приоритет).
- **index.md** — нейтральная преамбула вместо «правила ещё не приняты».
- **adoption.md** — перенумеровать этапы (сейчас два «7»).

## D. `xtc-toaster`

- `packages/web`: localization, `test-toasts` из `use-cases/` и `PLAIN` из eslint-конфига,
  распил `editor.store.svelte.ts`, env из presentation в entrypoints/композицию.
- `packages/server`: привести к профилю `service` — `domain`, классы с `execute`, `composition/`,
  без `node:path` в application; станет service-эталоном.
- Бэклог: `iwwwanow_xtc-toaster/docs/backlog/2026-12-06_playbook-fixes.md`.

## E. `kanalveschaniya`

Привести к правилам (не записывать отступления): классы с `execute`, порты в `application`,
`composition/` и баррели слоёв, `loadConfig(env)`, fs через порт, `repositories/`, плоская
`docs/`, `AGENTS.md` после рефакторинга.
Бэклог: `iwwwanow_kanalveschaniya/docs/backlog/2026-12-06_playbook-refactor.md`.

## F. `@iwwwanow/eslint-config`

Собирать здесь и публиковать в GitHub Packages через GitHub Actions; проекты подключают пакет из
реестра. Тогда `Enforced by` перестанет обещать больше, чем есть в service-эталонах.

## Порядок работ

1. **C** — проверки, чтобы правки правил ловились машиной.
2. **A + B** — формулировки, профили, новые правила.
3. **D / E** — проекты.
4. **F** — отдельной задачей.
