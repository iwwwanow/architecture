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

Направления между суб-областями `infrastructure` — только через их баррели: репозиторий берёт схему из
`db/index.ts` (соединение открывает `composition`, `db-01`), адаптер и воркер читают `t` из
`localization/index.ts`, тип контракта `*.store.ts` приходит из `repositories/index.ts`, загрузчик
текстов читает реестр ключей из барреля `application` (`txt-01`, `txt-02`, `uc-05`). Остальные
соседи друг друга не видят.

Эталон — `kanalveschaniya/src`: `infrastructure/presentation`, `adapters`, `workers`, `localization`,
`shared`, `entrypoints/main.ts`. Долги: `xtc-toaster/packages/server` — нет `domain/` и `composition/`;
`kanalveschaniya` — алиасы слоёв не заведены, а `nam-04` требует их в `service` (миграция).
