# Профиль `service` — фоновая служба

Бот, воркер, API без собственного UI, синхронизатор.

## Дерево

```
src/
├── domain/             # типы, инварианты, доменные интерфейсы
├── application/        # юс-кейсы, порты, репозитории (интерфейсы), mappers/, shared/
├── infrastructure/
│   ├── adapters/       # реализации портов (внешние API, файлы, очереди)
│   ├── repositories/   # реализации репозиториев (БД)
│   ├── db/             # открытие БД, схема, миграции
│   ├── presentation/   # входящие адаптеры: HTTP, бот, health
│   └── workers/        # циклы обработки очереди
├── composition/        # infrastructure.module.ts → application.module.ts →
│                       # presentation.module.ts, root.module.ts, index.ts
├── config.ts           # единственное чтение process.env, схема и валидация
├── logger.ts           # единственный логгер
└── main.ts             # конфиг → composeApp → lifecycle
```

`domain` здесь — контракты ядра (типы + порты) и только при реальной потребности; entity/value
object ради паттерна не заводятся.

## Правила

Действуют `bnd`, `uc`, `sta`, `nam`, `rel`, `txt`, `db`, `doc`, `tst`, `ver`. Дополнительно:

- входящие и исходящие адаптеры различаются, даже если технология одна: Telegram-бот вызывает
  юс-кейсы, Telegram-канал реализует порт;
- у каждой стадии обработки задачи свой retry-бюджет и backoff; артефакт стадии сохраняется, чтобы
  повтор не переделывал предыдущую;
- startup recovery обязателен: задача, оставшаяся `processing` после падения, не теряется;
- `/healthz` проверяет живость event loop и зависимостей, где это дёшево.

Эталон — `kanalveschaniya`, `src/`; ещё один — `xtc-toaster`, `packages/server/src`.
