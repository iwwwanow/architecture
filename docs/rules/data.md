# Данные и миграции

## arch-db-01 — Схема в infrastructure, SQL только в репозиториях

**Status:** draft
**Applies to:** service
**Enforced by:** review
**Since:** 1.0.0

Схема БД, открытие соединения и миграции — в `infrastructure/`. SQL и запросы через ORM — только в
репозиториях; `application` и `domain` не знают про таблицы. Сырой SQL, который не выражается
query builder'ом, остаётся в репозитории.

Почему — одно место знания о схеме; иначе `application` начинает зависеть от колонок и ломается при
миграции. Эталон — `kanalveschaniya/src/infrastructure/repositories/sqlite-queue.repository.ts`,
`src/infrastructure/db/schema/app.schema.ts`.

Исключения — нет.

## arch-db-02 — Миграции применяются на старте

**Status:** draft
**Applies to:** service
**Enforced by:** review
**Since:** 1.0.0

Миграции применяются при запуске; изменение схемы коммитится вместе со SQL и снапшотом. Миграция,
несовместимая со старым образом, — major-релиз (в 0.x — осознанный переход на 1.0 по `ver-03`);
перед деплоем делается бэкап данных. Команда и место бэкапа — в README проекта, восстановление
проверено хотя бы раз. Идемпотентные переименования — на старте, до миграций.

Почему — откат образа на несовместимую схему невозможен; это должно быть явным событием, а не
сюрпризом при деплое. Эталон — `kanalveschaniya/src/infrastructure/db/app.db.ts`,
`drizzle/app/`, `kanalveschaniya/docs/planning.md` (3.0.0 и бэкап `DATA_DIR`).

Исключения — нет.
