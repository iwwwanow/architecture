# Профиль `service` — фоновая служба

Бот, воркер, API без собственного UI, синхронизатор.

## Дерево

```
src/
├── domain/             # типы, инварианты, доменные интерфейсы; имена по понятию, без скоупа
├── application/
│   ├── ports/          # контракты наружу; контракт сообщения { key, params }
│   ├── repositories/   # контракты состояния домена
│   ├── use-cases/      # сценарии, один публичный execute
│   └── shared/         # чистые помощники (*.util.ts)
├── infrastructure/
│   ├── presentation/   # входящие адаптеры: handlers/, transport/, utils/
│   ├── adapters/       # реализации портов
│   ├── repositories/   # реализации репозиториев; *.store.ts — хранилище одного адаптера
│   ├── db/             # *.db.ts, schema/*.schema.ts, utils/*.util.ts, миграции
│   ├── workers/        # циклы обработки очереди (*.worker.ts)
│   ├── localization/   # тексты и t.localization.ts
│   └── shared/         # общие помощники (*.helper.ts), порт не реализуют
├── composition/        # infrastructure.module.ts → application.module.ts →
│                       # presentation.module.ts, root.module.ts, index.ts
├── config.ts           # единственное чтение process.env, схема и валидация
└── entrypoints/
    └── main.ts         # конфиг → composeApp → lifecycle
```

`domain` здесь — контракты ядра (типы + порты) и только при реальной потребности; entity/value
object ради паттерна не заводятся.

## Правила

Действуют `bnd`, `uc`, `sta`, `nam`, `rel`, `txt`, `db`, `doc`, `tst`, `ver`. Дополнительно:

- внутри `infrastructure` входящие и исходящие адаптеры различаются, даже если технология одна:
  Telegram-бот (`infrastructure/presentation/`) вызывает юс-кейсы, Telegram-канал
  (`infrastructure/adapters/`) реализует порт;
- `worker` — драйвер в `infrastructure/workers/`: вызывает юс-кейсы, порт не реализует;
- тексты и `t()` — в `infrastructure/localization/`; `application` описывает сообщение
  `{ key, params }`, а `presentation`, `adapters` и `workers` читают `t` из этого же слоя;
- у каждой стадии обработки задачи свой retry-бюджет и backoff; артефакт стадии сохраняется, чтобы
  повтор не переделывал предыдущую;
- startup recovery обязателен: задача, оставшаяся `processing` после падения, не теряется;
- `/healthz` проверяет живость event loop; проверка зависимости добавляется, только если за сигналом
  следует перезапуск или выход процесса.

Эталон — `xtc-toaster/packages/server` (`infrastructure/presentation/` — целевая раскладка; долг —
`repository/` вместо `repositories/`, нет `domain/` и `composition/`). `kanalveschaniya/src` — долг:
`presentation/` и `localization` ещё на верхнем уровне.
