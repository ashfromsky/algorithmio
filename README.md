# Algorithmio

**Багатомовна платформа для покрокового трасування та бенчмаркінгу алгоритмів.**  
Виконує реальний код на **Python, JavaScript, Go, Rust, C++ та Java** через єдиний ізольований протокол, прив’язує кожен крок до рядка вихідного коду та вимірює продуктивність без інструментального шуму.

**Live:** https://algorithmio.yappin.studio *(Cloudflare Workers + FastAPI/Docker backend)*

---

## Можливості

- **6 мов виконання** — єдина бібліотека алгоритмів на Python, Node.js, Go, Rust, C++ та Java з попередньою компіляцією нативних ранерів.
- **Source-aware Trace (`N ≤ 60`)** — відображення справжнього коду, автоматичне визначення рядка за `code_ref` (наприклад, `quicksort.partition.swap`), виміряний час `duration_ms` і покроковий відладчик із режимами `Реал. час` (за реальною швидкістю мов) та `1:1 крок`.
- **Чистий Benchmark (`N = 100–3 000`)** — 5 прогонів на кожен розмір, прогрів JIT для Java та JS, два режими: порівняння **алгоритмів** або **усіх 6 мов** (`Min / Avg / Max`, `Ops/s`, порівняння та обміни).
- **Каталог CP-Algorithms** — автоматична синхронізація категорій `Sorting` та `Searching` із збереженням SHA, посилань та атрибуції CC BY-SA 4.0.
- **GitHub OAuth та Share** — вхід через GitHub (`HttpOnly` JWT), публічні посилання `/?c=<id>` для гостей та історія останніх 10 порівнянь у профілі.

---

## Інтерфейс

### Покрокове трасування

![Покрокове трасування алгоритмів у Algorithmio](docs/screenshots/trace.png)

### Бенчмарк 6 мов

![Бенчмарк продуктивності на Python, JavaScript, Go, Rust, C++ та Java](docs/screenshots/benchmark.png)

---

## Підтримувані алгоритми

| Категорія | Алгоритми | Складність |
| :--- | :--- | :--- |
| **Sorting** | Quick Sort, Bubble Sort, Merge Sort, Insertion Sort, Counting Sort, Radix Sort | `O(n log n)` / `O(n²)` / `O(n + k)` |
| **Searching** | Binary Search, Ternary Search, Linear Search *(сценарії `found` / `not_found`)* | `O(log n)` / `O(n)` |

> Алгоритм стає доступним у платформі лише після реалізації та проходження conformance-тестів на всіх 6 мовах.

---

## Архітектура

```text
backend/
├── algorithms/
│   ├── catalog.json                  # Метадані, хеші перевірених реалізацій
│   ├── sources/cp-algorithms/        # Маніфест та атрибуція CC BY-SA 4.0
│   └── implementations/<lang>/       # Один файл на мову з маркерами @algo / @ref
├── runners/                          # Єдиний JSON stdin/stdout протокол + build.sh
└── app/                              # FastAPI, SQLAlchemy 2.0, Alembic, OAuth, Executor
frontend/                             # React 19, TypeScript, Zustand, Recharts, Tailwind
cloudflare/                           # Workers Static Assets + /api/* проксі на бекенд
infra/                                # Dockerfile.backend та compose-конфіги (local / VPS)
contracts/                            # OpenAPI схема та згенеровані TS-типи
```

### Розподіл відповідальності: Backend vs Frontend

Фронтенд **не виконує і не симулює** алгоритми в браузері — усі обчислення, трасування та вимірювання часу відбуваються на сервері в реальних рантаймах.

#### Що виконує Backend (`backend/`)
- **Генерація входів і оркестрація** — детерміновано будує масиви за `seed` і розподілом (`random`, `reversed`, `nearly-sorted`, `sorted`), перевіряє готовність алгоритму в `catalog.json` і паралельно запускає унікальні пари `(алгоритм, мова)`.
- **Ізольоване виконання у 6 мовах** — для кожної мови піднімає окремий підпроцес (`python3`, `node`, скомпільовані нативні бінарники `go` / `rust` / `cpp` і JVM для `java`) з обміном через JSON `stdin`/`stdout`, лімітом паралельності та таймаутом.
- **Чисті заміри продуктивності (`*_bench`)** — виконує неінструментований код із наносекундним таймером і попереднім прогрівом JIT (Java, JS): як швидкий замір `duration_ms` (`N = 250`) для вкладки трасування, так і повну серію бенчмарків (`N = 100–3 000`, по 5 прогонів).
- **Збір траси та прив’язка до коду (`*_trace`)** — фіксує послідовність кроків (`init`, `compare`, `swap`, `write`, `lock`, `found`, `done`) і зіставляє `code_ref` із точними рядками вихідного коду за маркерами `@ref:`.
- **Дані та автентифікація** — обслуговує GitHub OAuth (`HttpOnly` JWT), зберігає публічні share-порівняння (`/?c=<id>`) та персональну історію користувачів у PostgreSQL (Neon).

#### Що виконує Frontend (`frontend/`)
- **Керування параметрами та ліниве завантаження** — відправляє налаштування на `POST /api/compare`; під час старту й роботи у вкладці **Трасування** запитує лише трасу, а повний **Бенчмарк** запускає лише при переході на відповідну вкладку.
- **Плеєр трасування** — відновлює кадри стану масиву (`traceRebuilder.ts`) із готового серверного журналу `trace`, забезпечує паузу, навігацію по кроках, скрубер, підсвітку активного рядка коду та два режими відтворення: **`Реал. час`** (масштабує швидкість панелей за реальним `duration_ms` мов) і **`1:1 крок`**.
- **Візуалізація бенчмарків та UI** — будує графіки масштабування (`Лінійна` / `Лог` шкала), таблицю порівняння (`Min / Avg / Max`, `Ops/s`, операції), інтерфейс входу через GitHub, історію та перемикання мови (`UA` / `EN`).

#### Edge-проксі (`cloudflare/`)
- **Cloudflare Worker** віддає зібрану статику `frontend/dist` і через `run_worker_first: ["/api/*"]` проксить усі `/api/*`-запити (включно з редиректами та cookie для GitHub OAuth) на FastAPI-бекенд (`BACKEND_URL`), залишаючи вбудований JS/D1-режим лише як fallback без `BACKEND_URL`.

---

## Швидкий старт

### Вимоги

- Python `3.12+` та `uv`
- Node.js `22+` та `pnpm`
- `go`, `rustc`, `g++`, `javac` / `java`
- Docker Compose (для PostgreSQL)

### Локальний запуск

```sh
cp .env.example .env
make infra-up          # запуск PostgreSQL
make migrate           # міграції Alembic (users, comparisons)
make build-runners     # компіляція Go, Rust, C++, Java ранерів
make dev-back          # FastAPI + Granian на :8000
make dev-front         # Vite dev server на :5173
```

### Корисні команди

| Команда | Призначення |
| :--- | :--- |
| `make sync-algorithms` | Оновлення каталогу з `cp-algorithms` та `cp-algorithms-aux` |
| `make build-runners` | Збірка нативних ранерів у `backend/runners/bin/` |
| `make contracts` | Експорт `contracts/openapi.json` та генерація `schema.d.ts` |
| `make test` | Conformance-тести (6 мов), Executor, OAuth, Share та Benchmark |

---

## Ліцензія

Код проєкту поширюється за ліцензією **Apache License v2.0** — деталі у файлі [LICENSE](LICENSE).  
Довідкові матеріали та структури, адаптовані з [CP-Algorithms](https://cp-algorithms.com), використовуються згідно з [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (див. [ATTRIBUTION.md](backend/algorithms/sources/cp-algorithms/ATTRIBUTION.md)).
