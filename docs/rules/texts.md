# Пользовательские тексты

## arch-txt-01 — Тексты в файле на локаль

**Status:** draft
**Applies to:** web, service
**Enforced by:** тест локализации
**Since:** 1.0.0

Пользовательские тексты живут в `localization/<lang>.localization.json` — один файл на локаль, рядом
единственный загрузчик (`t(key, params)`). Место — по потребителям: только UI (`web`) —
`presentation/localization/`; и presentation, и исходящий адаптер (`service`) —
`application/localization/`, слой, куда оба смотрят внутрь. Ключи типизированы; плейсхолдеры
`{name}` проверяются на сборке: ключ без значения — ошибка, а не `undefined` в сообщении. Правка
текста не требует правки кода; набор ключей и плейсхолдеров у всех локалей один.

Почему — тексты меняются чаще логики; разбросанные строки нельзя проверить и перевести, а файл на
локаль делает расхождение перевода видимым на сборке. Эталоны —
`xtc-toaster/packages/web/src/presentation/localization/` (`en.localization.json`, `t()`,
`localization.util.test.ts`) для web и `kanalveschaniya/src/application/localization/`
(`ru.localization.json`, `t.localization.ts`, `t.localization.test.ts`) для service.

Исключения — сообщения ошибок из `application` и сервера показываются как есть: чтобы их перевести,
ошибке нужен код, а не текст. Технические сообщения логов не локализуются. Дев-страницы
(`?menu`) — вне.
