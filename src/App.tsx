import { useEffect, useMemo, useState } from 'react'
import {
  budgetSplit,
  buildInsights,
  expensesByCategory,
  filterByMonth,
  groupOther,
  monthlySeries,
  summarize,
} from './domain/analytics'
import {
  addMonths,
  currentMonth,
  formatMoney,
  formatPercent,
  formatSignedPercent,
  monthKey,
  monthLabel,
} from './domain/format'
import type { TransactionInput } from './domain/types'
import { useFinance } from './state/useFinance'
import { useOnline } from './state/useOnline'
import { BudgetBars } from './ui/BudgetBars'
import { CashflowChart } from './ui/CashflowChart'
import { CategoryDonut } from './ui/CategoryDonut'
import { Insights } from './ui/Insights'
import { MonthSwitcher } from './ui/MonthSwitcher'
import { StatCard } from './ui/StatCard'
import { TransactionForm } from './ui/TransactionForm'
import { TransactionList } from './ui/TransactionList'
import {
  IconArrowDown,
  IconArrowUp,
  IconChart,
  IconDemo,
  IconList,
  IconOverview,
  IconPlus,
  IconWallet,
  IconWifiOff,
} from './ui/icons'

type View = 'overview' | 'operations' | 'analytics'

const VIEWS: Array<{ id: View; label: string; icon: typeof IconOverview }> = [
  { id: 'overview', label: 'Обзор', icon: IconOverview },
  { id: 'operations', label: 'Операции', icon: IconList },
  { id: 'analytics', label: 'Аналитика', icon: IconChart },
]

function delta(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}

function deltaHint(current: number, previous: number, empty: boolean): string {
  if (empty) return 'нет операций за месяц'
  const value = delta(current, previous)
  if (value === null) return 'нет базы для сравнения'
  const rounded = Math.round(value * 10) / 10
  if (rounded === 0) return 'без изменений к прошлому месяцу'
  return `${formatSignedPercent(rounded, 1)} к прошлому месяцу`
}

export default function App() {
  const { state, addTransaction, deleteTransaction, clearAll, loadDemo } = useFinance()
  const online = useOnline()
  const [view, setView] = useState<View>('overview')
  const [month, setMonth] = useState(() => currentMonth())
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    if (!formOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFormOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [formOpen])

  const monthly = useMemo(() => filterByMonth(state.transactions, month), [state.transactions, month])
  const summary = useMemo(() => summarize(monthly), [monthly])
  const previousSummary = useMemo(
    () => summarize(filterByMonth(state.transactions, addMonths(month, -1))),
    [state.transactions, month],
  )
  const categories = useMemo(() => expensesByCategory(monthly), [monthly])
  const topCategories = useMemo(() => groupOther(categories, 6), [categories])
  const series = useMemo(() => monthlySeries(state.transactions, month, 6), [state.transactions, month])
  const split = useMemo(() => budgetSplit(monthly), [monthly])
  const insights = useMemo(() => buildInsights(state.transactions, month), [state.transactions, month])

  const isFuture = month > currentMonth()
  const prevLabel = monthLabel(addMonths(month, -1), true)

  const handleSubmit = (input: TransactionInput) => {
    addTransaction(input)
    setFormOpen(false)
    setMonth(monthKey(input.date))
    if (view === 'analytics') setView('overview')
  }

  const handleClear = () => {
    if (!window.confirm('Удалить все операции? Это действие нельзя отменить.')) return
    clearAll()
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand__mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="brand__text">
            <strong>FinTrack</strong>
            <small>личные финансы</small>
          </span>
        </a>

        <nav className="sidebar__nav" aria-label="Разделы приложения">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item${view === id ? ' is-active' : ''}`}
              aria-current={view === id ? 'page' : undefined}
              onClick={() => setView(id)}
            >
              <Icon />
              <span>{label}</span>
              {id === 'operations' && state.transactions.length > 0 && (
                <em>{state.transactions.length}</em>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar__note">
          <span className="privacy-icon" aria-hidden="true">
            <IconWallet />
          </span>
          <strong>Данные остаются у вас</strong>
          <p>Операции хранятся только в этом браузере. Без регистрации, серверов и трекеров.</p>
        </div>

        <div className={`net-status${online ? '' : ' is-offline'}`} role="status">
          <span className="net-status__dot" aria-hidden="true" />
          {online ? 'Онлайн · синхронизация не нужна' : 'Офлайн · приложение работает'}
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar__title">
            <span className="eyebrow">
              {view === 'overview' && 'Дашборд'}
              {view === 'operations' && 'Журнал'}
              {view === 'analytics' && 'Разбор бюджета'}
            </span>
            <h1>
              {view === 'overview' && 'Финансы под контролем'}
              {view === 'operations' && 'Все операции'}
              {view === 'analytics' && 'Аналитика месяца'}
            </h1>
          </div>
          <div className="topbar__actions">
            {view !== 'operations' && <MonthSwitcher month={month} onChange={setMonth} />}
            <button type="button" className="btn btn--primary" onClick={() => setFormOpen(true)}>
              <IconPlus width={18} height={18} />
              Добавить операцию
            </button>
          </div>
        </header>

        {!online && (
          <div className="offline-banner" role="alert">
            <IconWifiOff />
            <span>Соединение потеряно. Вы можете продолжать вносить операции — они сохранятся локально.</span>
          </div>
        )}

        {!state.isDemo && state.transactions.length === 0 && (
          <div className="demo-banner demo-banner--empty">
            <span className="demo-banner__icon" aria-hidden="true">
              <IconWallet />
            </span>
            <div className="demo-banner__text">
              <strong>Журнал пуст · баланс 0 ₽</strong>
              <span>Добавьте первый доход или расход — или посмотрите, как выглядят графики на демо-данных за 6 месяцев.</span>
            </div>
            <div className="demo-banner__actions">
              <button type="button" className="btn btn--small btn--ghost" onClick={loadDemo}>
                Показать демо
              </button>
            </div>
          </div>
        )}

        {state.isDemo && (
          <div className="demo-banner">
            <span className="demo-banner__icon" aria-hidden="true">
              <IconDemo />
            </span>
            <div className="demo-banner__text">
              <strong>Демо-режим: 6 месяцев учебных операций</strong>
              <span>Изучите графики, затем очистите данные и внесите свои — всё хранится в браузере.</span>
            </div>
            <div className="demo-banner__actions">
              <button type="button" className="btn btn--small btn--ghost" onClick={loadDemo}>
                Обновить демо
              </button>
              <button type="button" className="btn btn--small btn--dark" onClick={handleClear}>
                Начать с нуля
              </button>
            </div>
          </div>
        )}

        {view === 'overview' && (
          <>
            <section className="stats" aria-label="Итоги месяца">
              <StatCard
                label="Баланс месяца"
                value={formatMoney(summary.balance)}
                hint={isFuture ? 'будущий месяц' : deltaHint(summary.balance, previousSummary.balance, monthly.length === 0)}
                tone="balance"
                icon={<IconWallet />}
                featured
              />
              <StatCard
                label="Доходы"
                value={formatMoney(summary.income)}
                hint={isFuture ? 'будущий месяц' : deltaHint(summary.income, previousSummary.income, monthly.length === 0)}
                tone="income"
                icon={<IconArrowUp />}
              />
              <StatCard
                label="Расходы"
                value={formatMoney(summary.expenses)}
                hint={
                  isFuture
                    ? 'будущий месяц'
                    : monthly.length === 0
                      ? 'нет операций за месяц'
                      : `${deltaHint(summary.expenses, previousSummary.expenses, false)} · ${prevLabel}`
                }
                tone="expense"
                icon={<IconArrowDown />}
              />
              <StatCard
                label="Норма сбережений"
                value={formatPercent(summary.savingsRate, 1)}
                hint={
                  summary.income > 0
                    ? summary.savingsRate >= 20
                      ? 'цель 20% достигнута'
                      : 'цель 20% дохода'
                    : 'нужен доход за месяц'
                }
                tone="savings"
                icon={<IconChart />}
              />
            </section>

            <div className="grid grid--overview">
              <section className="panel panel--wide" aria-labelledby="cashflow-title">
                <header className="panel__head">
                  <div>
                    <span className="eyebrow">6 месяцев</span>
                    <h2 id="cashflow-title">Доходы и расходы</h2>
                  </div>
                  <span className="panel__meta">до {monthLabel(month, true)}</span>
                </header>
                <CashflowChart points={series} />
              </section>

              <section className="panel" aria-labelledby="categories-title">
                <header className="panel__head">
                  <div>
                    <span className="eyebrow">Структура</span>
                    <h2 id="categories-title">Категории расходов</h2>
                  </div>
                </header>
                <CategoryDonut items={topCategories} total={summary.expenses} />
              </section>

              <section className="panel" aria-labelledby="recent-title">
                <header className="panel__head">
                  <div>
                    <span className="eyebrow">{monthLabel(month)}</span>
                    <h2 id="recent-title">Последние операции</h2>
                  </div>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setView('operations')}
                  >
                    Все операции
                  </button>
                </header>
                <TransactionList transactions={monthly} onDelete={deleteTransaction} compact />
              </section>

              <div className="grid__side">
                <Insights insights={insights} />
                <section className="panel budget-preview" aria-labelledby="budget-preview-title">
                  <header className="panel__head">
                    <div>
                      <span className="eyebrow">Правило 50 / 30 / 20</span>
                      <h2 id="budget-preview-title">Распределение дохода</h2>
                    </div>
                  </header>
                  <BudgetBars split={split} />
                </section>
              </div>
            </div>
          </>
        )}

        {view === 'operations' && (
          <section className="panel" aria-labelledby="all-operations-title">
            <header className="panel__head">
              <div>
                <span className="eyebrow">Журнал операций</span>
                <h2 id="all-operations-title">Все операции</h2>
              </div>
              <span className="panel__meta">
                {state.transactions.length} шт. · {state.isDemo ? 'демо-данные' : 'ваши данные'}
              </span>
            </header>
            {state.transactions.length === 0 && (
              <div className="empty-inline">
                <p>Журнал пуст.</p>
                <span>Добавьте первый доход или расход — аналитика пересчитается автоматически.</span>
              </div>
            )}
            <TransactionList transactions={state.transactions} onDelete={deleteTransaction} />
          </section>
        )}

        {view === 'analytics' && (
          <div className="grid grid--analytics">
            <section className="panel" aria-labelledby="budget-title">
              <header className="panel__head">
                <div>
                  <span className="eyebrow">{monthLabel(month)}</span>
                  <h2 id="budget-title">Правило 50 / 30 / 20</h2>
                </div>
                <span className="panel__meta">доход {formatMoney(summary.income)}</span>
              </header>
              <BudgetBars split={split} />
              <p className="panel__note">
                Ориентир для планирования: до 50% дохода — обязательные расходы, до 30% — желания,
                минимум 20% — сбережения. Это ориентир, а не строгий норматив.
              </p>
            </section>

            <section className="panel" aria-labelledby="analytics-categories-title">
              <header className="panel__head">
                <div>
                  <span className="eyebrow">Структура</span>
                  <h2 id="analytics-categories-title">Куда уходят деньги</h2>
                </div>
              </header>
              <CategoryDonut items={topCategories} total={summary.expenses} />
            </section>

            <section className="panel panel--wide" aria-labelledby="analytics-cashflow-title">
              <header className="panel__head">
                <div>
                  <span className="eyebrow">Динамика за 6 месяцев</span>
                  <h2 id="analytics-cashflow-title">Доходы и расходы</h2>
                </div>
              </header>
              <CashflowChart points={series} />
            </section>

            <div className="grid__side">
              <Insights insights={insights} />
              <section className="panel" aria-labelledby="analytics-table-title">
                <header className="panel__head">
                  <div>
                    <span className="eyebrow">Помесячно</span>
                    <h2 id="analytics-table-title">Сводка</h2>
                  </div>
                </header>
                <div className="table-wrap">
                  <table className="summary-table">
                    <thead>
                      <tr>
                        <th scope="col">Месяц</th>
                        <th scope="col">Доходы</th>
                        <th scope="col">Расходы</th>
                        <th scope="col">Баланс</th>
                      </tr>
                    </thead>
                    <tbody>
                      {series.map((point) => (
                        <tr key={point.month} className={point.month === month ? 'is-current' : ''}>
                          <th scope="row">{monthLabel(point.month, true)}</th>
                          <td>{formatMoney(point.income)}</td>
                          <td>{formatMoney(point.expenses)}</td>
                          <td className={point.balance < 0 ? 'is-negative' : 'is-positive'}>
                            {formatMoney(point.balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        )}

        <footer className="footer">
          <span>FinTrack · офлайн-first PWA</span>
          <span>Данные не покидают ваш браузер</span>
        </footer>
      </div>

      {formOpen && (
        <TransactionForm
          initialDate={`${month}-${month === currentMonth() ? String(new Date().getDate()).padStart(2, '0') : '01'}`}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  )
}
