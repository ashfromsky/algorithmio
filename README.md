# Algorithmio

**Багатомовна платформа для покрокового трасування та бенчмаркінгу алгоритмів.**  
Виконує реальний код на **Python, JavaScript, Go, Rust, C++ та Java** через єдиний ізольований протокол, прив’язує кожен крок до рядка вихідного коду та вимірює продуктивність без інструментального шуму.

**Live (Cloudflare Workers):** https://algorithmio.yappin.studio

---

## Можливості

- **6 мов виконання** — єдина бібліотека алгоритмів на Python, Node.js, Go, Rust, C++ та Java з попередньою компіляцією нативних ранерів.
- **Source-aware Trace (`N ≤ 60`)** — відображення справжнього коду, автоматичне визначення рядка за `code_ref` (наприклад, `quicksort.partition.swap`) та покроковий відладчик.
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
contracts/                            # OpenAPI схема та згенеровані TS-типи
```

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

Код проєкту поширюється за ліцензією **Affero General Public License v2.0 (AGPL-2.0)** — деталі у файлі [LICENSE](LICENSE).  
Довідкові матеріали та структури, адаптовані з [CP-Algorithms](https://cp-algorithms.com), використовуються згідно з [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) (див. [ATTRIBUTION.md](backend/algorithms/sources/cp-algorithms/ATTRIBUTION.md)).
