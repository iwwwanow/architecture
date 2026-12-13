# Надёжность

Служба и UI: что общее, что только у `service`. Конфиг, обработчики процесса, очередь и health —
приметы службы; классификация ошибок и канал, в который они попадают, — общие.

## arch-rel-01 — Конфиг: схема, один раз, на старте

**Status:** draft
**Applies to:** service
**Enforced by:** review + config.test.ts
**Since:** 1.0.0

Конфиг читается один раз: `loadConfig(env)` в `config.ts`, вызывается из `entrypoints/`.
Валидируется схемой (`zod` или явный парсер). `process.env` не используется вне `config.ts` и
`entrypoints/`; дальше конфиг передаётся аргументом. Отсутствие обязательного значения, неверный
тип, опечатка — падение на старте, а не `NaN` в середине работы. Схема задаёт дефолты и coercion,
тип выводится из неё.

Почему — упасть на старте дешевле, чем через час в обработке запроса. Эталоны —
`kanalveschaniya/src/config.ts` (`loadConfig(env)` с валидацией),
`xtc-toaster/packages/server/src/config.ts` (`positive()` не даёт `NaN`).

Исключения — нет.

## arch-rel-02 — Логи и секреты

**Status:** draft
**Applies to:** service
**Enforced by:** review + console-logger.adapter.test.ts, redact.helper.test.ts
**Since:** 1.0.0

Один логгер на проект. Все аргументы проходят через redaction; секрет регистрируется явно. Сырой
объект ошибки не печатается: URL с токеном живёт в поле `path`. В `domain`/`application` нет
`console.log`. Контекст (job id, worker id) — в сообщении.

**Модуль.** Логгер — порт в `application` (`application/ports/logger.port.ts`: уровни и `child(tag)`)
и один адаптер (`infrastructure/adapters/console-logger.adapter.ts`). Модуля в корне `src` нет: слой
получает логгер через конструктор или параметром (`execute(job, log)`), юс-кейс его не импортирует и
не знает, куда тот пишет. Одно событие — одна строка; ошибки идут в stderr, остальное в stdout.

**Redaction — на записи.** Секрет не должен попасть ни в лог, ни в хранилище, и гарантирует это тот,
кто пишет: адаптер логгера редактирует каждую строку, репозитории — текст, который сохраняют
(`queue.error`, `error_log.error`). `application` о секретах не знает: он форматирует ошибку и
передаёт её репозиторию. Реестр секретов и шаблоны форм (например, токен Telegram) — тоже
infrastructure, регистрируются на старте, до первого лога.

Почему — токен в логах равносилен утечке: он остаётся в истории контейнера.
Эталоны — `kanalveschaniya/src/application/ports/logger.port.ts`,
`src/infrastructure/adapters/console-logger.adapter.ts`,
`src/infrastructure/repositories/sqlite-error-log.repository.ts`.

Исключения — нет.

## arch-rel-03 — Обработчики процесса

**Status:** draft
**Applies to:** service
**Enforced by:** review
**Since:** 1.0.0

`unhandledRejection` логируется, процесс продолжает работу. `uncaughtException` логируется и
завершается с кодом 1. Оба обработчика идут через логгер, а не через обработчик рантайма по
умолчанию: тот печатает сырое значение.

Почему — зависший процесс ловит health, а необработанный rejection не должен превращаться в
crash-loop. Эталон — `kanalveschaniya/src/entrypoints/main.ts`.

Исключения — нет.

## arch-rel-04 — Стадии и retry-бюджеты

**Status:** draft
**Applies to:** service
**Enforced by:** review
**Since:** 1.0.0

Работа из двух и более стадий с повторами (сеть, файлы, внешние API) — явная машина состояний. У
каждой стадии свой счётчик попыток и backoff; артефакт стадии сохраняется, чтобы повтор не
переделывал предыдущую. Переходы — только через репозиторий.

Почему — общий счётчик заставляет перекачивать файл из-за неудачной доставки; сохранённый артефакт
делает повтор дешёвым. Эталон — `kanalveschaniya/src/domain/queue.ts` (статусы, `retry_after`,
`deliver_retry_after`), `src/application/use-cases/download-job.use-case.ts`,
`src/application/use-cases/deliver-job.use-case.ts`.

Исключения — нет.

## arch-rel-05 — Классификация ошибок и таймауты

**Status:** draft
**Applies to:** web, service
**Enforced by:** review
**Since:** 1.0.0

Ошибка классифицируется: permanent или transient. Permanent — ошибки, которые повтор не исправит:
404, DRM, исчерпанная квота, неверный ввод; задача уходит в `failed` с причиной из enum, а
пользователь сразу видит результат. Transient — 429, 5xx, сетевые сбои — в retry-бюджет. Адаптер
маппит ошибку чужой системы в свою модель, не отдавая сырой текст наверх.

Внешний вызов не оставляет UI в вечном ожидании: у него есть таймаут, отмена или явное состояние
недоступности. Значение задано в коде или конфиге, дефолт драйвера не используется. Открытое
соединение — не ответ: молчащий сокет ограничен сроком так же, как запрос. Длинная операция с
прогрессом (кадры, частичная загрузка) держит прогресс, а не фиксированный срок на всё: срок
продлевается событием, а тишина дольше своего предела — ошибка и снятая блокировка.

Почему — ретрай 404 сжигает бюджет и задерживает очередь; сырой ответ чужой системы протекает в UI
и логи и ломается при смене API; вечное ожидание неотличимо от зависания, а фиксированный срок на
долгую операцию обрывает её на середине. Эталон — `kanalveschaniya/src/domain/block-reason.ts`
(причина из enum), `src/application/use-cases/download-job.use-case.ts`,
`xtc-toaster/packages/web/src/infrastructure/adapters/http-image-upload.adapter.ts` (ответ сервера
разбирается схемой, сырой — в `cause`).

Исключения — нет.

## arch-rel-06 — Startup recovery

**Status:** draft
**Applies to:** service
**Enforced by:** review
**Since:** 1.0.0

Задача, оставшаяся в in-flight состоянии после падения, восстанавливается на старте и считается
попыткой. Потерянных задач нет: либо возврат в очередь, либо `failed` после исчерпания попыток.

Почему — без восстановления задача навсегда висит в `processing` и блокирует очередь.
Эталон — `kanalveschaniya/src/application/use-cases/recover-stuck-jobs.use-case.ts`, вызов в
`src/entrypoints/main.ts`.

Исключения — нет.

## arch-rel-07 — Ретраи идемпотентны

**Status:** draft
**Applies to:** service
**Enforced by:** review
**Since:** 1.0.0

Перед повтором проверяется, не выполнен ли уже side effect: файл сохранён, сообщение отправлено,
запись создана. Повтор не должен дублировать результат.

Почему — падение после side effect, но до фиксации статуса иначе дублирует загрузку.
Эталон — `kanalveschaniya/src/application/use-cases/deliver-job.use-case.ts` (проверка `store.find`
перед `save`).

Исключения — нет.

## arch-rel-08 — Health отражает живость

**Status:** draft
**Applies to:** service
**Enforced by:** review
**Since:** 1.0.0

`/healthz` проверяет живость event loop (heartbeat). Проверка зависимости добавляется, только если за
сигналом следует действие: оркестратор перезапускает по `unhealthy` или процесс сам выходит с
ненулевым кодом. Сигнал, который никто не обрабатывает, — ложное спокойствие, а не health. Зависший,
но не упавший процесс должен быть перезапущен.

Почему — liveness по «процесс запущен» не отличает зависание от работы и требует ручного ребута;
проверка БД без реакции на `unhealthy` ничего не лечит —
`kanalveschaniya/docs/backlog/2026-10-15_healthz-no-db-check-docker-no-restart.md`. Эталон —
`kanalveschaniya/src/infrastructure/presentation/handlers/health.handler.ts`.

Исключения — нет.

## arch-rel-09 — Ошибки UI — в один канал

**Status:** proposed
**Applies to:** web
**Enforced by:** review
**Since:** —

Ошибка, которую видит пользователь, показывается в одном канале на приложение — тосте, баннере или
странице ошибки. `application` не пишет в `console`: ошибка возвращается результатом или уходит в
логгер presentation. Ошибка не теряется: у каждого `catch` есть сообщение пользователю либо запись в
лог с контекстом.

Почему — разрозненный `console.error` не виден пользователю, а дублирование каналов путает и
раздваивает сообщение. Эталон — пока нет: в `xtc-toaster/packages/web` ошибки идут через
`console.error` (`from-toast-file.use-case.ts`), это известный долг.

Исключения — нет.
