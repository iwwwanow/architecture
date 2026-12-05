# Planning — iwwwanow_architecture

## Сейчас

- [x] Ревью первого списка правил.
- [x] Записать правила в `docs/rules/` (47, статус `draft`).
- [x] Создать `iwwwanow/architecture`, включить release-workflow.
- [x] Скилл `architecture-audit` в `~/.agents/skills` (private) — читает правила отсюда.
- [x] Мигрировать `xtc-toaster` на `composition/` (профиль `web`), сослаться на плейбук в
      `packages/web/AGENTS.md`.

## Дальше

- [ ] Отрефакторить второй пакет `xtc-toaster` (`contract` или `server`) по правилам — первая
      проверка на другой природе кода; каждое трение — правка правила.
- [ ] Разметить `kanalveschaniya` против правил: порты в `domain`, фабрики вместо `execute` —
      записать отступления в его `AGENTS.md` или исправить.
- [ ] Прогнать `architecture-audit` на `xtc-toaster` и `kanalveschaniya`, решения по найденному
      зафиксировать.
- [ ] Вынести общий `@iwwwanow/eslint-config` (границы, имена, скоупы) в пакет с версией.
- [x] Указатель на плейбук и граница «только личные проекты» в `private/.agents/AGENTS.md`
      (раздел «Architecture playbook», 05.12).

## Открытые вопросы

- Когда продвигать `draft` → `stable`: после того как правило отработало в двух проектах и есть
  эталон в каждом.
