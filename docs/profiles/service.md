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
│   ├── adapters/       # реализации портов; shared/ — помощники без порта (*.helper.ts)
│   ├── repositories/   # реализации репозиториев; *.store.ts — хранилище одного адаптера
│   ├── db/             # *.db.ts, schema/*.schema.ts, utils/*.util.ts, миграции
│   └── workers/        # циклы обработки очереди (*.worker.ts)
├── presentation/       # входящие адаптеры: handlers/, transport/, localization/, utils/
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

- входящие и исходящие адаптеры различаются, даже если технология одна: Telegram-бот вызывает
  юс-кейсы, Telegram-канал реализует порт;
- тексты и `t()` — только в `presentation/localization/`; `application` описывает сообщение
  `{ key, params }`, а `infrastructure` получает рендерер через `composition`;
- у каждой стадии обработки задачи свой retry-бюджет и backoff; артефакт стадии сохраняется, чтобы
  повтор не переделывал предыдущую;
- startup recovery обязателен: задача, оставшаяся `processing` после падения, не теряется;
- `/healthz` проверяет живость event loop; проверка зависимости добавляется, только если за сигналом
  следует перезапуск или выход процесса.

Эталон — `kanalveschaniya`, `src/`; `xtc-toaster/packages/server` — долг до рефакторинга: там ещё
`infrastructure/presentation/` и `repository/`.
