# Состояние

## arch-sta-01 — У состояния один владелец

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

У каждого состояния ровно один владелец. Копий источника истины нет: производные значения
вычисляются, а не хранятся и не синхронизируются вручную.

Почему — две копии расходятся при первом же пропущенном обновлении, и какая из них «правильная»
определяется только отладкой. Эталон — `xtc-toaster/packages/web/src/presentation/state/flow-view.util.ts`
(модель и выделение выводятся из одного `flow`).

Исключения — кэш допустим, если у него явный владелец, срок жизни и правило инвалидации.

## arch-sta-02 — Domain-состояние — репозиторию, UI-состояние — store

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Состояние, которое попадает в файл, артефакт или на сервер, принадлежит репозиторию. Состояние
взгляда и управления (playhead, открытая группа, выделение, drag, прогресс) — store. UI-состояние
может быть входом юс-кейса, но не хранится в нём.

Почему — смешение domain-состояния с UI ломает undo, persist и рендер: непонятно, что сохранять.
Эталон — `xtc-toaster/packages/web/AGENTS.md` («Три вещи, которые легко спутать»),
`infrastructure/repositories/in-memory-editor.repository.svelte.ts`.

Исключения — нет.

## arch-sta-03 — UI получает состояние односторонними пропсами

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Фреймворк не владеет доменным массивом: компонент получает `flowNodes` / `flowEdges` односторонними
пропами или селекторами. Каждое изменение приходит событием (`onnodedragstop`, `ondelete`,
`onconnect`) и пишется юс-кейсом. Двусторонний `bind` на доменное состояние запрещён.

Почему — `bind` мутирует состояние мимо юс-кейса и undo, и это не видно по коду компонента.
Эталон — `xtc-toaster/packages/web/src/presentation/components/editor.component.svelte`.

Исключения — локальное UI-состояние самого компонента (открыт ли поповер) — обычный `$state`.

## arch-sta-04 — Жест фиксируется на завершении

**Status:** draft
**Applies to:** web
**Enforced by:** review
**Since:** 1.0.0

Во время жеста (drag, resize) временное состояние может жить в копии фреймворка. На завершении оно
фиксируется одним юс-кейсом. Промежуточные кадры жеста в репозиторий не пишутся.

Почему — библиотека графа меняет позиции десятки раз в секунду; запись каждого кадра в репозиторий
засоряет историю и ломает undo. Эталон — `xtc-toaster/packages/web/AGENTS.md` (клавиатура и
`move-nodes`), `presentation/hooks/row-drag.hook.svelte.ts`.

Исключения — нет.

## arch-sta-05 — Переживает перезапуск — только через persist-порт

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Всё, что должно пережить перезапуск, идёт через persist-порт. Формат и хранилище — дело адаптера;
юс-кейс и store не знают про `localStorage`, файл или таблицу. Запись — через юс-кейс, пауза и
дебаунс — presentation.

Почему — формат хранения меняется чаще домена; протечка хранилища в store делает миграцию формата
рефакторингом UI. Эталон — `xtc-toaster/packages/web/src/application/repositories/persist.repository.ts`,
`infrastructure/repositories/local-storage-persist.repository.ts`.

Исключения — нет.
