# Профиль `web` — SPA

Клиентское приложение: UI, сервер по HTTP/WS, состояние редактора.

## Дерево

```
src/
├── application/            # юс-кейсы, порты, репозитории (интерфейсы), entities,
│                           # mappers/, shared/ и localization/ (реестр ключей) — без I/O
├── infrastructure/
│   ├── presentation/       # входящие адаптеры: view model, компоненты, хуки, стили
│   ├── adapters/           # исходящие адаптеры портов
│   ├── repositories/       # реализации репозиториев
│   ├── localization/       # тексты и t.localization.ts
│   └── shared/             # общие помощники (*.helper.ts)
├── composition/            # сборка: один модуль на слой + root.module.ts, index.ts — баррель
│   ├── infrastructure.module.ts
│   ├── application.module.ts
│   ├── presentation.module.ts
│   ├── root.module.ts
│   └── index.ts
├── config.ts               # единственное чтение import.meta.env, схема и валидация
└── entrypoints/            # монтирование страницы и отладочный вход — вызовы, не логика
```

Слой без собственности (например, `domain`) не заводится «для полноты»: модель редактора живёт
в `application/entities/`.

## Правила

Действуют группы `bnd`, `uc`, `sta`, `nam`, `rel`, `txt`, `doc`, `tst`, `ver`. Дополнительно:

- `import.meta.env` читается только в `config.ts` (`loadConfig(env)`); `loadConfig` вызывается из
  `entrypoints/main.ts`, дальше конфиг идёт аргументом в `composeApp(config)` и пропом в приложение.
  В других слоях обращений к `import.meta.env` нет.
- `entrypoints/` монтирует страницу и запускает отладочный вход: читает конфиг, зовёт
  `composeApp(config)` и `applyDebug`, глушит по сигналу. Сам отладочный сценарий — модуль
  `composition/debug.module.ts` (`bnd-08`), а не код во входе.
- Пропсы, жест и `bind` — `sta-03`, `sta-04`.
- Компоненты, которые инстанцирует фреймворк, берут store из контекста с типизированным ключом;
  всё остальное — пропсами.
- Стили — из общей UI-библиотеки, если она есть; локальная копия помечается `TODO` и уходит в
  бэклог как кандидат в библиотеку.
- Клавиатура и встроенные горячие клавиши фреймворка не конфликтуют: поведение фреймворка
  отключается явно.

Эталон — `xtc-toaster`, `packages/web/src` (ветка `feat/eslint-config`); `presentation` и
`localization` — под `infrastructure`.
