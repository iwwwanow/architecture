# Профиль `service` — фоновая служба

Бот, воркер, API без собственного UI, синхронизатор.

## Дерево

```
src/
├── domain/             # типы, инварианты, доменные интерфейсы; имена по понятию, без скоупа
├── application/
│   ├── ports/          # контракты наружу
│   ├── repositories/   # контракты состояния домена
│   ├── use-cases/      # сценарии, один публичный execute
│   ├── shared/         # чистые помощники (*.util.ts)
│   └── localization/   # тексты, которые читают presentation и исходящий адаптер
├── infrastructure/
│   ├── adapters/       # реализации портов; shared/ — помощники без порта (*.helper.ts)
│   ├── repositories/   # реализации репозиториев; *.store.ts — хранилище одного адаптера
│   ├── db/             # *.db.ts, schema/*.schema.ts, utils/*.util.ts, миграции
│   └── workers/        # циклы обработки очереди (*.worker.ts)
├── presentation/       # входящие адаптеры: handlers/ (событие), transport/ (соединение), utils/
├── composition/        # infrastructure.module.ts → application.module.ts →
│                       # presentation.module.ts, root.module.ts, index.ts
├── config.ts           # единственное чтение process.env, схема и валидация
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
- `/healthz` проверяет живость event loop; проверка зависимости добавляется, только если за сигналом
  следует перезапуск или выход процесса.

Эталон — `kanalveschaniya`, `src/`; `xtc-toaster/packages/server` — долг до рефакторинга: там ещё
`infrastructure/presentation/` и `repository/`.
