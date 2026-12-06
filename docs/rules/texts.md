# Пользовательские тексты

## arch-txt-01 — Тексты в файле на локаль

**Status:** draft
**Applies to:** web, service
**Enforced by:** тест локализации
**Since:** 1.0.0

Пользовательские тексты и единственный загрузчик `t(key, params)` живут только в
`presentation/localization/`: один `<lang>.localization.json` на локаль. `application` текстов не
хранит — он описывает сообщение контрактом `{ key, params }` (тип `TextKey` — там же, в контракте
порта), а строку рендерит `presentation`. `infrastructure` получает рендерер через `composition` и
вызывает его при отправке: импортировать `presentation` адаптеру нельзя. Ключи типизированы;
плейсхолдеры `{name}` проверяются на сборке: ключ без значения — ошибка, а не `undefined` в
сообщении. Правка текста не требует правки кода; набор ключей и плейсхолдеров у всех локалей один.

Почему — тексты меняются чаще логики; разбросанные строки нельзя проверить и перевести, а файл на
локаль делает расхождение перевода видимым на сборке. Эталон —
`xtc-toaster/packages/web/src/presentation/localization/` (`en.localization.json`, `t()`,
`localization.util.test.ts`). Service-проект переносит каталог из `application/localization/` в
`presentation/localization/` — долг, `docs/planning.md`.

Исключения — пользовательская ошибка приходит из `application` кодом/дескриптором, а текст рендерит
`presentation`; технические сообщения логов не локализуются; дев-страницы (`?menu`) — вне.
