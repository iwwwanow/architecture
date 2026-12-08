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
│   └── localization/   # реестр ключей и контракт сообщения { key, params }
├── infrastructure/
│   ├── presentation/   # входящие адаптеры: handlers/, transport/, utils/
│   ├── adapters/       # реализации портов
│   ├── repositories/   # реализации репозиториев; *.store.ts — хранилище одного адаптера
│   ├── db/             # *.db.ts, schema/*.schema.ts, utils/*.util.ts, миграции
│   ├── workers/        # циклы обработки очереди (*.worker.ts)
│   ├── localization/   # тексты и t.localization.ts
│   └── shared/         # общие помощники (*.helper.ts)
├── composition/        # infrastructure.module.ts → application.module.ts →
│                       # presentation.module.ts, root.module.ts, index.ts
├── config.ts           # единственное чтение process.env, схема и валидация
└── entrypoints/
    └── main.ts         # конфиг → composeApp → lifecycle
```

`domain` здесь — типы и инварианты; доменные интерфейсы — только по `uc-04`; entity/value object
ради паттерна не заводятся.

## Правила

Действуют `bnd`, `uc`, `sta`, `nam`, `rel`, `txt`, `db`, `doc`, `tst`, `ver`.

Нормы — в правилах; профиль задаёт только дерево и набор групп. Специфика службы — `bnd-06`
(входящие и исходящие адаптеры, `worker`), `uc-06` (общий помощник — не порт), `rel-04`, `rel-06`,
`rel-08`, `txt-01`.

Эталон — `kanalveschaniya/src`: `infrastructure/presentation`, `adapters`, `workers`, `localization`,
`shared`, `entrypoints/main.ts`. `xtc-toaster/packages/server` — долг: `repository/` вместо
`repositories/`, нет `domain/` и `composition/`.
