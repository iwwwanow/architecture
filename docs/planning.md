# Planning — iwwwanow_architecture

## Сейчас

- [x] Ревью первого списка правил.
- [x] Записать правила в `docs/rules/` (47, статус `draft`).
- [x] Создать `iwwwanow/architecture`, включить release-workflow.
- [x] Скилл `architecture-audit` в `~/.agents/skills` (private) — читает правила отсюда.
- [x] Мигрировать `xtc-toaster` на `composition/` (профиль `web`), сослаться на плейбук в
      `packages/web/AGENTS.md`.

## Дальше

- [x] Привести правила в порядок по ревью 06.12: сначала проверки в `scripts/`, затем
      формулировки и профили — `docs/backlog/2026-12-06_playbook-review-decisions.md`; выпущено
      `1.1.0`–`1.3.1`, остаток — план 07.12.
- [ ] `packages/server` у `xtc-toaster` под профиль `service`: линтер подключён (`1.3.1`),
      баррели и суб-области есть; остаток — реестр кодов ошибок, хранилище и юс-кейсы,
      `composition/`, `entrypoints/main.ts` — `docs/plans/2026-12-07_playbook-v1.4-and-service.md`
      (фазы 5–6).
- [x] Привести `kanalveschaniya` к профилю `service`: слои, имена, локализация, логгер, store —
      ветка `refactor/architecture-audit`; правила обновлены под её решения (см. «Решения 06.12»).
- [x] `kanalveschaniya`: перенести `src/presentation/` → `src/infrastructure/presentation/`,
      `src/application/localization/` → `src/infrastructure/localization/`,
      `src/infrastructure/adapters/shared/` → `src/infrastructure/shared/`, `src/main.ts` →
      `src/entrypoints/main.ts`; notifier — на `{ key, params }`; отступление `tst-01` записано в
      `AGENTS.md`.
- [ ] `kanalveschaniya`: перевести тесты юс-кейсов на фейки (`nam-02`, `tst-04`), добавить
      таймауты (`rel-05`).
- [ ] `xtc-toaster/packages/lib`: привести к дереву профиля (`src/`) или зафиксировать корневое
      дерево; сейчас `main.ts` и слои лежат в корне пакета. Заморожен до отдельного решения;
      сейчас в нём только удаление `application/`.
- [x] Прогнать `architecture-audit` на `xtc-toaster` (06.12 и 07.12) и `kanalveschaniya`;
      решения — `xtc-toaster/docs/backlog/2026-12-0{6,7}_architecture-audit.md` и план 07.12.
- [ ] Выполнить план 07.12: плейбук `1.4.0` и сервер под профиль `service` —
      `docs/plans/2026-12-07_playbook-v1.4-and-service.md`.
- [x] `@iwwwanow/eslint-config` — пакет в `packages/eslint-config` (профиль `web`), опубликован
      `1.1.0` в GitHub Packages; `xtc-toaster/packages/web` переведён на него (`1.3.1`).
- [x] `@iwwwanow/eslint-config`: `service`-профиль выпущен `1.3.0`, подключён в
      `xtc-toaster/packages/server` (`1.3.1`).
- [ ] Подключить `@iwwwanow/eslint-config` в `kanalveschaniya` (профиль `service`): конфиг и
      `lint`-гейт в CI бота — после суб-областей `infrastructure` (план 07.12, фаза 6).
- [x] Указатель на плейбук и граница «только личные проекты» в `private/.agents/AGENTS.md`
      (раздел «Architecture playbook», 05.12).

## Решения 06.12 (после `kanalveschaniya`)

- [x] `infrastructure` — внешний контур: `presentation`, `adapters`, `workers`, `localization`,
      `shared` на одном уровне; `presentation` — не отдельный слой (`bnd-01`, `bnd-02`, `bnd-04`,
      `nam-01`).
- [x] Входящий адаптер — `handler`/`transport` в `infrastructure/presentation`, исходящий — только
      `.adapter.ts` в `infrastructure/adapters`; `worker` — драйвер в `infrastructure/workers` и
      вызывает юс-кейсы (`bnd-06`).
- [x] Логгер — порт в `application` + один адаптер; redaction на записи, реестр секретов — в
      infrastructure (`rel-02`). Модуля `src/logger.ts` больше нет.
- [x] Локализация — `infrastructure/localization/`; `application` описывает сообщение
      `{ key, params }`, а `presentation`, `adapters` и `workers` читают `t` из своего слоя
      (`txt-01`).
- [x] Хранилище одного адаптера — `*.store.ts` в `infrastructure/repositories/`, не репозиторий
      (`uc-05`, `nam-01`).
- [x] `/healthz` — liveness event loop; проверка зависимости только с реакцией на сигнал (`rel-08`).
- [x] `Enforced by` у `bnd`/`nam`/`uc`: линтер указан для web, для service/lib — `review`, пока нет
      конфига.
- [x] Загрузчик локали — `t.localization.ts` (`txt-01`, `nam-01`).
- [x] `bnd-05`/`bnd-08`: `main.ts` только в `entrypoints`, lifecycle — в `bnd-08`, `bnd-05` — только
      сборка.
- [x] Свести дубли: `nam-02`/`uc-03`, `bnd-04`/`nam-03`/`nam-04`, `uc-05`/`sta-05`,
      `doc-03`/`doc-04`; `uc-03` и `doc-03` — `deprecated`, ID не переиспользованы.
- [x] `xtc-toaster`: перенести `presentation` и `localization` под `infrastructure/`, переименовать
      `localization.util.ts` → `t.localization.ts`, обновить импорты и тесты — `9e7bb09`; пути
      эталонов в правилах обновлены (`4e32817`, `1.3.1`).
- [x] `@iwwwanow/eslint-config`: исходник на `infrastructure/presentation` и
      `infrastructure/localization`; `service`-профиль выпущен (`1.3.0`).

## Открытые вопросы

- Когда продвигать `draft` → `stable`: после того как правило отработало в двух проектах и есть
  эталон в каждом.
