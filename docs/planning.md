# Planning — iwwwanow_architecture

## Сейчас

- [x] Ревью первого списка правил.
- [x] Записать правила в `docs/rules/` (47, статус `draft`).
- [x] Создать `iwwwanow/architecture`, включить release-workflow.
- [x] Скилл `architecture-audit` в `~/.agents/skills` (private) — читает правила отсюда.
- [x] Мигрировать `xtc-toaster` на `composition/` (профиль `web`), сослаться на плейбук в
      `packages/web/AGENTS.md`.

## Дальше

- [ ] Привести правила в порядок по ревью 06.12: сначала проверки в `scripts/`, затем
      формулировки и профили — `docs/backlog/2026-12-06_playbook-review-decisions.md`.
- [ ] Отрефакторить `packages/server` у `xtc-toaster` под профиль `service` — первая проверка на
      другой природе кода; каждое трение — правка правила.
- [x] Привести `kanalveschaniya` к профилю `service`: слои, имена, локализация, логгер, store —
      ветка `refactor/architecture-audit`; правила обновлены под её решения (см. «Решения 06.12»).
- [ ] `kanalveschaniya`: записать отступление `tst-01` (линтера нет) с датой и условием снятия,
      перевести тесты юс-кейсов на фейки (`nam-02`, `tst-04`), добавить таймауты (`rel-05`);
      перенести `src/application/localization/` → `src/presentation/localization/` и `src/main.ts` →
      `src/entrypoints/main.ts`, notifier — на `{ key, params }` + renderer из `composition`.
- [ ] `xtc-toaster/packages/lib`: привести к дереву профиля (`src/`) или зафиксировать корневое
      дерево; сейчас `main.ts` и слои лежат в корне пакета.
- [ ] Прогнать `architecture-audit` на `xtc-toaster` и `kanalveschaniya`, решения по найденному
      зафиксировать.
- [x] `@iwwwanow/eslint-config` — пакет в `packages/eslint-config` (профиль `web`), опубликован
      `1.1.0` в GitHub Packages; `xtc-toaster/packages/web` переведён на него.
- [ ] Подключить `@iwwwanow/eslint-config` в `kanalveschaniya` (профиль `service`): экспорт
      `service` из пакета (скоупы `nam-01` уже расширены), затем конфиг и `lint`-гейт в CI бота.
      До этого `bnd`/`nam` там держатся на ревью.
- [x] Указатель на плейбук и граница «только личные проекты» в `private/.agents/AGENTS.md`
      (раздел «Architecture playbook», 05.12).

## Решения 06.12 (после `kanalveschaniya`)

- [x] `presentation` — верхний слой `src/`; входящий адаптер — `handler` (событие) или `transport`
      (соединение), исходящий — только `.adapter.ts` (`bnd-06`, `nam-01`).
- [x] Логгер — порт в `application` + один адаптер; redaction на записи, реестр секретов — в
      infrastructure (`rel-02`). Модуля `src/logger.ts` больше нет.
- [x] Локализация — только `presentation/localization/`; `application` описывает сообщение
      `{ key, params }`, `infrastructure` получает рендерер через `composition` (`txt-01`).
- [x] Хранилище одного адаптера — `*.store.ts` в `infrastructure/repositories/`, не репозиторий
      (`uc-05`, `nam-01`).
- [x] `/healthz` — liveness event loop; проверка зависимости только с реакцией на сигнал (`rel-08`).
- [x] `Enforced by` у `bnd`/`nam`/`uc`: линтер указан для web, для service/lib — `review`, пока нет
      конфига.
- [x] Загрузчик локали — `t.localization.ts` (`txt-01`, `nam-01`).
- [ ] `xtc-toaster`: переименовать `localization.util.ts` → `t.localization.ts`, обновить импорты и
      тест; после этого обновить эталон `txt-01`.
- [x] Свести дубли: `nam-02`/`uc-03`, `bnd-04`/`nam-03`/`nam-04`, `uc-05`/`sta-05`,
      `doc-03`/`doc-04`; `uc-03` и `doc-03` — `deprecated`, ID не переиспользованы.
- [ ] `bnd-05`/`bnd-08` (`main.ts`: сборка vs вход) — обсуждение, не трогали.

## Открытые вопросы

- Когда продвигать `draft` → `stable`: после того как правило отработало в двух проектах и есть
  эталон в каждом.
