# Planning — iwwwanow_architecture

## Сейчас

- [x] Ревью первого списка правил.
- [x] Записать правила в `docs/rules/` (47, статус `draft`).
- [x] Создать `iwwwanow/architecture`, включить release-workflow.
- [x] Скилл `architecture-audit` в `~/.agents/skills` (private) — читает правила отсюда.
- [x] Мигрировать `xtc-toaster` на `composition/` (профиль `web`), сослаться на плейбук в
      `packages/web/AGENTS.md`.

## Дальше

- [ ] Привести правила в порядок по ревью 06.12: сначала проверки в `scripts/`, затем
      формулировки и профили — `docs/backlog/2026-12-06_playbook-review-decisions.md`.
- [ ] Отрефакторить `packages/server` у `xtc-toaster` под профиль `service` — первая проверка на
      другой природе кода; каждое трение — правка правила.
- [ ] Привести `kanalveschaniya` к правилам (отступления не записываем) —
      `iwwwanow_kanalveschaniya/docs/backlog/2026-12-06_playbook-refactor.md`.
- [ ] Прогнать `architecture-audit` на `xtc-toaster` и `kanalveschaniya`, решения по найденному
      зафиксировать.
- [x] `@iwwwanow/eslint-config` — пакет в `packages/eslint-config` (профиль `web`), опубликован
      `1.1.0` в GitHub Packages; `xtc-toaster/packages/web` переведён на него.
- [ ] Подключить `@iwwwanow/eslint-config` в `kanalveschaniya` (профиль `service`), когда в пакете
      появится экспорт `service`: сначала расширить `arch-nam-01` под service-файлы (`redact.ts`,
      `db/*`, `presentation/*`, `workers/*`), выпустить 1.2.0, затем конфиг и `lint`-гейт в CI бота.
      До этого `bnd`/`nam` там держатся на ревью.
- [x] Указатель на плейбук и граница «только личные проекты» в `private/.agents/AGENTS.md`
      (раздел «Architecture playbook», 05.12).

## Открытые вопросы

- Когда продвигать `draft` → `stable`: после того как правило отработало в двух проектах и есть
  эталон в каждом.
