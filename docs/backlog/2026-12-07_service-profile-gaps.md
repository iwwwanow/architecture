# Пробелы профиля `service` после аудита kanalveschaniya

Аудит `kanalveschaniya` на плейбуке `v1.3.1` (`kanalveschaniya/docs/backlog/2026-12-07_architecture-audit.md`) дал три согласованных владельцем правки правил; `bnd-04`/`nam-04` (суб-области infrastructure) в этот список не входят — ими занимаются отдельно. Отправка — один PR тремя коммитами или три issue. Смежные разборы — `2026-12-06_rules-loopholes-audit.md`, `2026-12-06_playbook-review-decisions.md`.

## `arch-txt-01` — контракт сообщения в `application/localization`

Сейчас: «`application` текстов не хранит — он описывает сообщение контрактом `{ key, params }` (тип `TextKey` — там же, в контракте порта)»; дерево профиля кладёт контракт в `ports/`. Проблема: контракт — это `Notification`, `TextKey` и таблица плейсхолдеров `TEXT_PARAMS` (без неё `assertTextsValid()` не проверит ключи); разносить их по `ports/` и `shared/` нельзя, а порт из данных противоречит `uc-08`. Решение владельца: контракт живёт в `application/localization/` — рядом с текстами по смыслу, но в `application`; тексты остаются в `infrastructure/localization/`. Правка: заменить «там же, в контракте порта» на «в `application/localization/`, виден через баррель портов»; в дереве профиля добавить `application/localization/ # контракт сообщения { key, params } и таблица плейсхолдеров`. Зависимость: `@iwwwanow/eslint-config` (`src/naming.js:85`) разрешает `*.localization.ts` только в `infrastructure/localization/` — переезд файла в проекте требует правки `SCOPE_DIRS` в том же PR. Статус `draft`, тип `patch`.

## `arch-tst-04` — SQL-правило проверяется интеграционным тестом репозитория

Добавить абзац: «Правило, выраженное в SQL репозитория (фильтр статуса, порядок, стаггер), проверяет интеграционный тест репозитория в `tests/` на реальной БД. Тест юс-кейса рядом с кодом проверяет на фейках только то, что сценарий делает с результатом запроса. Дублировать одно другим не нужно». Причина — `kanalveschaniya/src/infrastructure/repositories/sqlite-queue.repository.ts` (`claim`, `claimForDelivery`, `requeueByBlockReason` со `ROW_NUMBER`) и пять юс-кейс-тестов на реальной SQLite. Статус `draft`, тип `patch`.

## `arch-bnd-08` — фатальная ошибка идёт через `main.ts`

Сейчас exit code — у `entrypoints`, но способ доставки фатальной ошибки из адаптера не описан. Решение владельца: всегда через входную точку, без отступления. Добавить: «Фатальную ошибку внешнего контура (неверный токен, отозванный бот) адаптер не завершает сам: он отдаёт её входной точке через callback/событие раннера (`onFatal`), а `main.ts` решает, выходить ли и с каким кодом». Причина — `kanalveschaniya/src/infrastructure/presentation/transport/telegram.transport.ts:47` (`process.exit(1)` при 401); проект переходит на шов `onFatal` по своему плану. Статус `draft`, тип `minor`.

## Побочное: эталон `arch-db-02` и архив `planning.md`

`kanalveschaniya/docs/planning.md` переезжает архивом в `docs/backlog/2026-12-07_planning-archive.md`; эталон `db-02` («`kanalveschaniya/docs/planning.md` — 3.0.0 и бэкап `DATA_DIR`») нужно перенаправить на архивный файл.
