# Пользовательские тексты

## arch-txt-01 — Тексты в файле на локаль

**Status:** draft
**Applies to:** web, service
**Enforced by:** t.localization.test.ts
**Since:** 1.0.0

Пользовательские тексты и единственный загрузчик `t.localization.ts` (`t(key, params)`) живут только
в `infrastructure/localization/`: один `<lang>.localization.json` на локаль. `application` текстов не
хранит — он описывает сообщение контрактом `{ key, params }` и держит реестр ключей в
`application/localization/` (`arch-txt-02`). `presentation`, `adapters` и `workers` читают `t` из
`infrastructure/localization`: это один слой, импорт между его суб-областями разрешён. Ключи типизированы;
плейсхолдеры `{name}` проверяются на сборке: ключ без значения — ошибка, а не `undefined` в сообщении.
Правка текста не требует правки кода; набор ключей и плейсхолдеров у всех локалей один.

Почему — тексты меняются чаще логики; разбросанные строки нельзя проверить и перевести, а файл на
локаль делает расхождение перевода видимым на сборке. Эталоны — для service
`kanalveschaniya/src/infrastructure/localization/` (`ru.localization.json`, `t.localization.ts`,
`t.localization.test.ts`); для web — `xtc-toaster/packages/web/src/infrastructure/localization/`
(`en.localization.json`, `t.localization.ts`).

Исключения — пользовательская ошибка приходит из `application` контрактом `{ key, params? }` по
реестру ключей (`arch-txt-02`), а текст рендерит `presentation`; технические сообщения логов не
локализуются; дев-страницы (`?menu`) — вне.

## arch-txt-02 — Пользовательское сообщение — ключ и параметры

**Status:** draft
**Applies to:** web, service
**Enforced by:** review + t.localization.test.ts (web), t.localization.test.ts (service)
**Since:** 1.4.0

Пользовательское сообщение пересекает границу слоя как `{ key, params? }`: `key` — из типизированного
реестра «ключ → допустимые плейсхолдеры», `params` — значения для подстановки. Текст рендерит только
`infrastructure/localization/` (`t(key, params)`); ни `application`, ни контракт сообщения текста не
несут. Реестр живёт в `application/localization/` и виден через баррель слоя, когда текстами владеет
одно приложение; в общем контракте — когда сообщением обмениваются несколько потребителей (web и
service).
Неизвестный ключ или незаданный плейсхолдер — ошибка сборки или теста, а не fallback: заглушка
маскирует опечатку и показывает пользователю техническое сообщение. Новый ключ добавляется в реестр,
локализацию и тест плейсхолдеров одним изменением.

Почему — ключ в контракте делает сообщение переводимым и проверяемым, а сервер перестаёт быть
единственным источником текста для клиента; одна форма на все профили — один способ проверки.

Эталоны — `xtc-toaster/packages/contract/src/error.ts` (реестр и контракт ws-сообщения) и
`xtc-toaster/packages/web/src/infrastructure/localization/` (`t`, `errorText`, тест реестра);
`kanalveschaniya/src/application/localization/notification.localization.ts` (`TEXT_PARAMS`,
`Notification`) и `kanalveschaniya/src/infrastructure/localization/`.

Исключения — помощник-обёртка над `t` (`errorText`) живёт в `presentation/utils`: он сводит
`{ key, params }` к строке для шаблона, но текст по-прежнему рендерит `t` из
`infrastructure/localization/`.
