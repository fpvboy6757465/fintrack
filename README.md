# FinTrack

![CI](https://github.com/fpvboy6757465/fintrack/actions/workflows/ci.yml/badge.svg)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0b1020)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--first-173F2F)
![License](https://img.shields.io/badge/license-MIT-green)

**FinTrack** — офлайн-first веб-приложение для учёта личных финансов: доходы и расходы,
бюджет по правилу 50/30/20, динамика за 6 месяцев и автоматические выводы по цифрам.
Работает как PWA: после первого визита открывается без сети, данные хранятся только
в браузере пользователя.

![Дашборд FinTrack](docs/screenshots/dashboard.png)

## Зачем это бизнесу

- **Ноль серверной стоимости.** Нет бэкенда, базы и аккаунтов: хранение на устройстве
  снимает расходы на инфраструктуру и риск утечки финансовых данных.
- **Высокая вовлечённость.** Дашборд сразу отвечает на вопросы «сколько я сохранил»,
  «куда ушли деньги» и «что изменилось к прошлому месяцу», а не просто хранит список.
- **Офлайн как преимущество.** Учёт расходов происходит в момент траты — в метро,
  самолёте, магазине с плохой связью. Service worker и локальное хранилище убирают
  зависимость от сети.
- **Готовый шаблон для финтех-продукта.** Доменная логика отделена от UI и хранилища:
  её можно переиспользовать в React Native, подключить банковские импорты или
  синхронизацию, не переписывая аналитику.
- **Прозрачные метрики.** Формулы нормы сбережений, долей категорий и инсайтов
  покрыты unit-тестами, а ключевые сценарии — E2E-тестами в реальном браузере.

## Возможности

- добавление доходов и расходов: сумма, категория, дата, комментарий, валидация формы;
- обзор месяца: баланс, доходы, расходы, норма сбережений и сравнение с прошлым месяцем;
- график доходов и расходов за 6 месяцев;
- кольцевая диаграмма расходов по категориям (топ-5 + «Остальное»);
- правило 50/30/20: обязательные расходы, желания и сбережения относительно дохода;
- автоматические инсайты: норма сбережений, дефицит, крупнейшая категория, тренд
  расходов, средний чек;
- журнал всех операций с фильтром по типу, поиском и удалением;
- переключение месяцев и просмотр прошлых периодов;
- демо-набор за 6 месяцев и сброс к пустому журналу с подтверждением;
- офлайн-режим (PWA): установка, кэш оболочки, индикатор потери сети;
- адаптивный интерфейс для десктопа и мобильных, доступные формы и клавиатура.

| Аналитика | Форма добавления |
|---|---|
| ![Аналитика](docs/screenshots/analytics.png) | ![Форма операции](docs/screenshots/form.png) |

<img src="docs/screenshots/mobile.png" width="300" alt="Мобильная версия FinTrack" />

## Архитектура

```mermaid
flowchart TB
    subgraph UI["React 19 · UI"]
        App["App.tsx<br/>месяц · вкладки · модалка"]
        Views["StatCard · CashflowChart<br/>CategoryDonut · BudgetBars · Insights<br/>TransactionForm · TransactionList"]
        Hooks["useFinance · useOnline"]
    end
    subgraph Domain["domain/ · чистые функции без React"]
        Analytics["analytics.ts<br/>summarize · monthlySeries<br/>budgetSplit · buildInsights"]
        Format["format.ts · categories.ts · types.ts"]
    end
    subgraph Data["data/"]
        Repo["financeRepository.ts<br/>валидация схемы · demo seed"]
    end
    LS[("localStorage<br/>fintrack.state.v1")]
    SW["public/sw.js<br/>Cache API<br/>shell + assets"]
    UI --> Hooks --> Repo --> LS
    UI --> Analytics
    Analytics --> Format
    Repo --> Format
    SW -. офлайн-загрузка .-> UI
```

- **`src/domain/`** — вся финансовая логика в чистых функциях: суммирование, серии по
  месяцам, доли категорий, 50/30/20, генерация инсайтов, фильтрация и форматирование.
  Не зависит от React и браузера, поэтому легко тестируется и переносится.
- **`src/data/financeRepository.ts`** — загрузка/сохранение состояния в `localStorage`,
  валидация прочитанной схемы, детерминированный демо-набор и безопасная деградация
  при повреждённых данных или недоступном хранилище.
- **`src/state/`** — `useFinance` (CRUD операций + автосохранение) и `useOnline`
  (подписка на `online`/`offline`).
- **`src/ui/`** — презентационные компоненты и SVG-графики без сторонних
  библиотек визуализации.
- **`public/sw.js`** — service worker: cache-first для ассетов, network-first с
  фолбэком для навигации и кэширование загруженных ресурсов по сообщению от клиента.
  `ignoreVary` обязателен, потому что Vite preview добавляет `Vary: Origin`, а запросы
  модулей отличаются от фонового `fetch` заголовком `Origin`.

### Модель данных

```ts
interface Transaction {
  id: string
  type: 'income' | 'expense'
  amount: number        // положительная сумма, округление до копеек
  categoryId: string
  date: string          // YYYY-MM-DD
  note: string
  createdAt: number
}
```

Состояние целиком лежит в одном ключе `fintrack.state.v1`:
`{ version: 1, isDemo: boolean, transactions: Transaction[] }`. При чтении проверяется
версия и каждая операция; при ошибке приложение не падает, а показывает демо-набор.

### Формулы

- **Баланс месяца** = доходы − расходы.
- **Норма сбережений** = баланс / доходы × 100% (0%, если доходов нет).
- **Доли категорий** = расходы категории / все расходы месяца × 100%.
- **50/30/20**: нужды (`need`) и желания (`want`) делятся на доход; сбережения =
  доход − нужды − желания; целевые доли 50% / 30% / 20% показаны маркерами на шкалах.
- **Тренд** = (расходы месяца − расходы прошлого месяца) / расходы прошлого месяца.

## Стек

| Слой | Технологии |
|---|---|
| UI | React 19, TypeScript 6, собственные SVG-графики, CSS с дизайн-токенами |
| Сборка | Vite 8 |
| Шрифты | Manrope Variable, Unbounded Variable (локально через `@fontsource-variable`) |
| Unit/компонентные тесты | Vitest 5, jsdom, Testing Library, jest-dom, user-event |
| E2E | Playwright 1.66 (Chromium), включая офлайн-сценарий |
| Линтер и типы | ESLint 10 (flat config, typescript-eslint), `tsc --noEmit` |
| PWA | Web App Manifest, service worker, Cache API |
| Поставка | Docker (multi-stage), nginx, docker compose |
| CI/CD | GitHub Actions: lint, types, unit, E2E, деплой на GitHub Pages |

## Быстрый старт

### Docker (одна команда)

```bash
docker compose up --build
```

Откройте <http://localhost:8080>. Контейнер собирает Vite-бандл и раздаёт его через
nginx с gzip, security-заголовками и корректным кэшированием.

### Локально

Нужен Node.js 22+.

```bash
npm ci
npm run dev          # http://localhost:5173
```

Production-сборка и предпросмотр:

```bash
npm run build
npm run preview      # http://localhost:4173
```

> В репозитории нет `.env` и внешних сервисов: приложение полностью самодостаточно.

## Скрипты

| Команда | Назначение |
|---|---|
| `npm run dev` | dev-сервер Vite |
| `npm run build` | `tsc --noEmit` + production-сборка |
| `npm run preview` | локальный просмотр `dist` |
| `npm run lint` | ESLint |
| `npm run typecheck` | проверка типов |
| `npm test` | Vitest (unit + компонентные) |
| `npm run test:e2e` | Playwright E2E (сам поднимает preview) |

Для Playwright локально используется системный Chromium, если он есть
(`/usr/bin/chromium` или переменная `PLAYWRIGHT_CHROMIUM_EXECUTABLE`); в CI
устанавливается браузер Playwright.

## Тесты и качество

- **37 unit/компонентных тестов** в 4 файлах:
  - `analytics.test.ts` — баланс, доли категорий, сворачивание хвоста, серии по
    месяцам, 50/30/20, все виды инсайтов, фильтры и поиск;
  - `format.test.ts` — деньги, проценты, даты, границы года;
  - `financeRepository.test.ts` — демо-набор, сохранение/чтение, повреждённый JSON,
    неверная версия, исключения хранилища, отсутствие `localStorage`;
  - `App.test.tsx` — рендер дашборда, добавление расхода и дохода с валидацией,
    закрытие по Escape, сброс демо, поиск/удаление, аналитика и переключение месяцев,
    сохранение между перезапусками.
- **4 E2E-сценария Playwright**: демо-дашборд и аналитика, добавление операций и
  перезагрузка, очистка/поиск/удаление, полноценная работа офлайн после первого визита.

```bash
npm run lint && npm run typecheck && npm test && npm run test:e2e
```

CI (`.github/workflows/ci.yml`) запускается на каждый push и pull request: отдельные
джобы `quality` (ESLint, TypeScript, Vitest) и `e2e` (Playwright с загрузкой отчёта).
После успешных проверок push в `main` собирает и публикует сайт на GitHub Pages.

## Структура

```
fintrack/
├── src/
│   ├── domain/              # типы, категории, форматирование, аналитика + тесты
│   ├── data/                # localStorage-репозиторий, демо-данные + тесты
│   ├── state/               # useFinance, useOnline
│   ├── ui/                  # компоненты, графики, иконки, форма
│   ├── test/setup.ts        # настройка Testing Library
│   ├── App.tsx              # оболочка, вкладки, дашборд, аналитика, журнал
│   └── styles.css           # дизайн-токены и адаптивная вёрстка
├── e2e/fintrack.spec.ts     # Playwright-сценарии
├── public/                  # icon.svg, manifest.webmanifest, sw.js
├── docs/screenshots/        # скриншоты для README и портфолио
├── Dockerfile               # multi-stage: node build → nginx
├── docker-compose.yml       # запуск одной командой
├── nginx.conf               # SPA-fallback, кэш, gzip, security-заголовки
└── .github/workflows/ci.yml # lint, types, unit, E2E, deploy Pages
```

## Ограничения

- данные живут только в одном браузере: нет экспорта/импорта, синхронизации между
  устройствами и резервных копий (очистка данных сайта удалит операции);
- одна валюта — рубль, без учёта курсов и инфляции;
- бюджет 50/30/20 — ориентир, а не персональная финансовая рекомендация;
- категории фиксированы в коде, пользовательских категорий и лимитов пока нет;
- PWA-кэш обновляется по версии `CACHE` в `public/sw.js`; при изменении стратегии
  кэширования версию нужно поднимать вручную.

## Roadmap

- [ ] экспорт/импорт JSON и CSV, резервное копирование;
- [ ] пользовательские категории и месячные лимиты;
- [ ] регулярные операции и прогноз баланса;
- [ ] несколько счетов и валют с курсами;
- [ ] синхронизация между устройствами (end-to-end шифрование, опционально);
- [ ] установка PWA-иконок 192/512 px для стора.

## Лицензия

MIT — см. [LICENSE](LICENSE).
