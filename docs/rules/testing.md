# Тесты и CI

## arch-tst-01 — Typecheck, lint и тесты гейтят релиз

**Status:** draft
**Applies to:** all
**Enforced by:** CI
**Since:** 1.0.0

Релиз невозможен, пока не прошли typecheck, lint и тесты. Красная проверка останавливает пайплайн,
а не превращается в предупреждение.

Почему — иначе «временный» красный тест доживает до прода; гейт должен быть один и обязательный.
Эталон — `xtc-toaster/.github/workflows/release.yml` (`test` → `release`).

Исключения — пока у профиля нет своего конфига линтера, отсутствие `lint` — записанное в `AGENTS.md`
отступление с датой и условием снятия (появление `@iwwwanow/eslint-config` для профиля). Молчаливый
пропуск — нарушение, а не исключение.

## arch-tst-02 — Тесты в окружении, близком к проду

**Status:** draft
**Applies to:** all
**Enforced by:** review (CI запускает; состав образа — ревью Dockerfile)
**Since:** 1.0.0

Тесты гоняются в том же образе, что и прод; если образа нет — на том же рантайме с теми же
системными библиотеками и кодеками. Локальный запуск воспроизводит CI одной командой.

Почему — «у меня работает» на другом ffmpeg или node — не сигнал. Эталон —
`xtc-toaster/Dockerfile` (`test` stage: `bun run typecheck && bun run lint && bun run test`),
`docker build --target test .`.

Исключения — нет.

## arch-tst-03 — Недетерминизм изолирован

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Источник недетерминизма (`Math.random`, время, порядок файлов, GPU) изолирован за портом или явным
параметром. Golden-снапшот обновляется отдельным коммитом `test: update snapshot — <причина>`; diff
снапшота виден в коммите целиком.

Почему — иначе тест падает через раз, а обновление снапшота становится способом «починить».
Эталон — `xtc-toaster/packages/lib/tests/__snapshots__/`, `docs/backlog/2026-10-06_lib-tech-debt.md`
(`colorNoise` и `Math.random`).

Исключения — нет.

## arch-tst-04 — Unit на фейках, интеграционные на границах

**Status:** draft
**Applies to:** all
**Enforced by:** review
**Since:** 1.0.0

Unit-тест юс-кейса подменяет порты фейками и проверяет правило. Интеграционный тест поднимает
реальную границу: `Bun.serve` на случайном порту, настоящую SQLite, реальный файл.

Почему — фейк на границе проверяет фейк, а реальная граница в unit-тесте делает его медленным и
хрупким. Эталоны — `xtc-toaster/packages/server/tests/server.test.ts`,
`kanalveschaniya/tests/`.

Исключения — нет.
