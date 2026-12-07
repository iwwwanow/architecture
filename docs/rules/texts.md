# Пользовательские тексты

## arch-txt-01 — Тексты в файле на локаль

**Status:** draft
**Applies to:** web, service
**Enforced by:** t.localization.test.ts
**Since:** 1.0.0

Пользовательские тексты и единственный загрузчик `t.localization.ts` (`t(key, params)`) живут только
в `infrastructure/localization/`: один `<lang>.localization.json` на локаль. `application` текстов не
хранит — он описывает сообщение контрактом `{ key, params }` (тип `TextKey` — там же, в контракте
порта). `presentation`, `adapters` и `workers` читают `t` из `infrastructure/localization`: это один
слой, импорт между его суб-областями разрешён. Ключи типизированы; плейсхолдеры `{name}` проверяются
на сборке: ключ без значения — ошибка, а не `undefined` в сообщении. Правка текста не требует правки
кода; набор ключей и плейсхолдеров у всех локалей один.

Почему — тексты меняются чаще логики; разбросанные строки нельзя проверить и перевести, а файл на
локаль делает расхождение перевода видимым на сборке. Эталоны — для service
`kanalveschaniya/src/infrastructure/localization/` (`ru.localization.json`, `t.localization.ts`,
`t.localization.test.ts`); для web — `xtc-toaster/packages/web/src/presentation/localization/`
(`en.localization.json`; переезд в `infrastructure/localization/` — долг).

Исключения — пользовательская ошибка приходит из `application` контрактом `{ key, params }` (как в
основном тексте), а текст рендерит `presentation`; технические сообщения логов не локализуются;
дев-страницы (`?menu`) — вне.
