# Юс-кейсы, порты и адаптеры

## arch-uc-01 — Один юс-кейс = одна операция

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-check-file (web: имена и директории); review (форма)
**Since:** 1.0.0

Юс-кейс — класс с единственным публичным `execute`. Связанные шаги — приватные методы, файл — один.
Форма одна на проект: класс с `execute`, без фабрик и «функций-юс-кейсов».

Почему — одинаковая форма делает сценарии находимыми и одинаково тестируемыми; смешанные формы
заставляют помнить, что где. Эталон —
`xtc-toaster/packages/web/src/application/use-cases/graph/move-nodes.use-case.ts`.

Исключения — нет.

## arch-uc-02 — Зависимости инжектятся

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Зависимости приходят в конструктор (порты, репозитории, чистые помощники). Юс-кейс не создаёт
адаптеры и не читает глобальное состояние. Тест подменяет зависимость фейком.

Почему — иначе сценарий нельзя проверить без БД, сети и браузера.
Эталон — `xtc-toaster/packages/web/src/application/use-cases/history/undo.use-case.ts`.

Исключения — юс-кейс без зависимостей можно создавать на месте: подменять в нём нечего.

## arch-uc-03 — Тест рядом с юс-кейсом

**Status:** deprecated
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0
**Deprecated:** слито с `arch-nam-02`: место и имя теста — правило имён, а не форма юс-кейса.
**Replaced by:** arch-nam-02

Тест юс-кейса лежит рядом и называется `<name>.use-case.test.ts`; интеграционный сценарий — в
`tests/`. Актуальная формулировка — `arch-nam-02`.

## arch-uc-04 — Порт принадлежит вызывающему

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Интерфейс порта объявляется в `application` — там, откуда его вызывают. `domain` владеет
интерфейсом только если домен использует его сам (например, репозиторий агрегата). Реализация —
в `infrastructure`.

Почему — DIP: контракт диктует вызывающий, а не адаптер; иначе форма порта определяется удобством
Telegram или БД. Решение принято 05.12.2026. Порт, объявленный в `domain`, — долг проекта, а не
образец. Эталон —
`xtc-toaster/packages/web/src/application/ports/image-upload.port.ts`.

Исключения — нет.

## arch-uc-05 — Репозиторий ≠ порт

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-check-file (web: имена и директории); review (форма)
**Since:** 1.0.0

Репозиторий хранит состояние домена и объявляется в `application/repositories/*.repository.ts`.
Порт описывает внешнюю службу и объявляется в `application/ports/*.port.ts`. Реализации —
`infrastructure/repositories/*` и `infrastructure/adapters/*`. Persist — репозиторий:
`persist.repository.ts` в `application/repositories/`, реализация — в `infrastructure/repositories/`.

**Хранилище одного адаптера — `store`.** Таблица или файл, которые нужны только адаптерам того же
слоя, — `store`: контракт объявляется в `infrastructure/repositories/<name>.store.ts` рядом с
реализацией и в `application` не попадает — там он был бы контрактом без вызывающего (`uc-04`).
Как только хранилище нужно `presentation` или юс-кейсу, оно становится репозиторием и переезжает в
`application/repositories/<name>.repository.ts`. Признак — не природа данных, а вызывающий.

Почему — у них разная природа: репозиторий отвечает за данные, порт — за действие наружу; смешение
делает хранение неотличимым от вызова API. Эталон —
`xtc-toaster/packages/web/src/application/repositories/editor.repository.ts`,
`packages/web/src/application/repositories/persist.repository.ts`,
`packages/web/src/application/ports/render-socket.port.ts`.

Исключения — интерфейс, который `domain` использует сам (`uc-04`); в эталонах такого нет.

## arch-uc-06 — Адаптер реализует один порт

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Один адаптер — один порт или репозиторий. Общий технический помощник (redaction, сериализация,
разбор ответа) — `infrastructure/shared/*.helper.ts`, порт не реализует и юс-кейсов не знает. Если
помощник нужен только одному адаптеру, он остаётся приватным файлом адаптера.

Почему — иначе порт и адаптер перестают быть парой, а замена одной реализации тянет чужую.
Эталон — `kanalveschaniya/src/infrastructure/shared/telegram-send-media.helper.ts`.

Исключения — нет.

## arch-uc-07 — Юс-кейс — оркестратор без состояния

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Юс-кейс оркестрирует: читает через репозиторий или порт, вызывает доменные методы, просит записать.
Логика сценария — порядок, fan-out, границы операции, ретраи стадии — живёт в нём. Он не владеет
изменяемым состоянием между вызовами (в полях только зависимости) и не лезет во внутренности
хранилища: ни SQL, ни `fs`, ни сокета, даже «одной строкой». Артефакт стадии (файл, кэш) — тоже
через порт: прямой `fs` запрещён и для него.

Почему — состояние в юс-кейсе нельзя ни перезапустить, ни распараллелить, а прямой I/O обходит
порт и тесты. Бизнес-правило живёт в `domain`, если выражается инвариантом сущности; иначе — в
юс-кейсе. Инвариант, понадобившийся второму юс-кейсу, уезжает в `domain`. Эталон —
`kanalveschaniya/src/application/use-cases/download-job.use-case.ts`,
`xtc-toaster/packages/web/src/application/use-cases/graph/delete-nodes.use-case.ts`.

Исключения — нет.

## arch-uc-08 — В `use-cases/` только юс-кейсы

**Status:** draft
**Applies to:** all
**Enforced by:** eslint-plugin-check-file (web: имена и директории); review (форма)
**Since:** 1.0.0

Маппинг между внешним форматом и моделью — `application/mappers/*.mapper.ts`. Чистый помощник
`application` — `application/shared/*.util.ts`. Файл без скоупа юс-кейса в `use-cases/` — нарушение,
а не исключение в конфиге линтера.

Почему — директория должна отвечать на вопрос «какие сценарии есть», а список исключений в конфиге
растёт молча. Решение принято 05.12.2026 (вариант б). Эталон —
`xtc-toaster/packages/web/src/application/mappers/flow.mapper.ts`,
`packages/web/src/application/shared/link.util.ts`.

Исключения — нет.
