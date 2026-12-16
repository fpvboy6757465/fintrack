import { describe, expect, it } from 'vitest'
import {
  budgetSplit,
  buildInsights,
  expensesByCategory,
  filterByMonth,
  filterTransactions,
  groupOther,
  monthlySeries,
  round1,
  round2,
  summarize,
} from './analytics'
import type { Transaction, TxType } from './types'

let seq = 0
function tx(
  type: TxType,
  amount: number,
  categoryId: string,
  date: string,
  note = '',
): Transaction {
  seq += 1
  return { id: `t${seq}`, type, amount, categoryId, date, note, createdAt: seq }
}

describe('summarize', () => {
  it('считает доходы, расходы, баланс и норму сбережений', () => {
    const list = [
      tx('income', 100000, 'salary', '2026-03-05'),
      tx('income', 20000.5, 'freelance', '2026-03-20'),
      tx('expense', 30000, 'housing', '2026-03-03'),
      tx('expense', 10000.25, 'groceries', '2026-03-04'),
    ]
    const summary = summarize(list)
    expect(summary.income).toBe(120000.5)
    expect(summary.expenses).toBe(40000.25)
    expect(summary.balance).toBe(80000.25)
    expect(summary.savings).toBe(80000.25)
    expect(summary.savingsRate).toBe(66.7)
  })

  it('возвращает нули для пустого списка и не уходит в минус по сбережениям', () => {
    expect(summarize([])).toEqual({
      income: 0,
      expenses: 0,
      balance: 0,
      savings: 0,
      savingsRate: 0,
    })
    const deficit = summarize([
      tx('income', 1000, 'salary', '2026-03-05'),
      tx('expense', 1500, 'housing', '2026-03-06'),
    ])
    expect(deficit.balance).toBe(-500)
    expect(deficit.savings).toBe(0)
    expect(deficit.savingsRate).toBe(-50)
  })
})

describe('filterByMonth', () => {
  it('оставляет только операции выбранного месяца', () => {
    const list = [
      tx('income', 1000, 'salary', '2026-03-01'),
      tx('expense', 200, 'cafe', '2026-03-31'),
      tx('expense', 300, 'cafe', '2026-04-01'),
    ]
    expect(filterByMonth(list, '2026-03').map((item) => item.amount)).toEqual([1000, 200])
  })
})

describe('expensesByCategory', () => {
  it('суммирует расходы по категориям и сортирует по убыванию', () => {
    const list = [
      tx('income', 5000, 'salary', '2026-03-01'),
      tx('expense', 1200, 'cafe', '2026-03-02'),
      tx('expense', 4300, 'housing', '2026-03-03'),
      tx('expense', 800, 'cafe', '2026-03-04'),
    ]
    const result = expensesByCategory(list)
    expect(result.map((item) => [item.category.id, item.amount, item.share])).toEqual([
      ['housing', 4300, 68.3],
      ['cafe', 2000, 31.7],
    ])
  })

  it('неизвестная категория попадает в «Остальное»', () => {
    const result = expensesByCategory([tx('expense', 500, 'crypto', '2026-03-02')])
    expect(result).toHaveLength(1)
    expect(result[0].category.id).toBe('other-aggregate')
    expect(result[0].share).toBe(100)
  })

  it('groupOther сворачивает хвост и корректно считает долю остатка', () => {
    const items = Array.from({ length: 8 }, (_, index) =>
      expensesByCategory([tx('expense', 100 - index * 10, `cat-${index}`, '2026-03-02')]),
    ).map(([item], index) => ({ ...item, category: { ...item.category, name: `K${index}` } }))
    const grouped = groupOther(items, 6)
    expect(grouped).toHaveLength(6)
    expect(grouped.at(-1)?.amount).toBe(120)
    expect(grouped.at(-1)?.category.id).toBe('other-aggregate')
    const total = 100 + 90 + 80 + 70 + 60 + 50 + 40 + 30
    expect(grouped.at(-1)?.share).toBe(round1((120 / total) * 100))
    expect(grouped.reduce((sum, item) => sum + item.amount, 0)).toBe(total)
  })
})

describe('monthlySeries', () => {
  it('возвращает 6 месяцев с нулями и заполняет нужные buckets', () => {
    const list = [
      tx('income', 100000, 'salary', '2025-11-05'),
      tx('expense', 20000, 'housing', '2025-11-03'),
      tx('expense', 5000, 'cafe', '2026-02-10'),
      tx('expense', 9999, 'cafe', '2026-03-01'),
    ]
    const series = monthlySeries(list, '2026-02', 6)
    expect(series.map((point) => point.month)).toEqual([
      '2025-09',
      '2025-10',
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ])
    expect(series[0]).toMatchObject({ income: 0, expenses: 0, balance: 0 })
    expect(series[2]).toMatchObject({ label: 'Ноя', income: 100000, expenses: 20000, balance: 80000 })
    expect(series[5]).toMatchObject({ income: 0, expenses: 5000, balance: -5000 })
    expect(series.some((point) => point.month === '2026-03')).toBe(false)
  })
})

describe('budgetSplit', () => {
  it('раскладывает доход на нужды, желания и сбережения', () => {
    const list = [
      tx('income', 100000, 'salary', '2026-03-05'),
      tx('expense', 40000, 'housing', '2026-03-03'),
      tx('expense', 15000, 'groceries', '2026-03-04'),
      tx('expense', 20000, 'cafe', '2026-03-06'),
    ]
    const split = budgetSplit(list)
    expect(split.needs).toBe(55000)
    expect(split.wants).toBe(20000)
    expect(split.savings).toBe(25000)
    expect(split.needsShare).toBe(55)
    expect(split.wantsShare).toBe(20)
    expect(split.savingsShare).toBe(25)
    expect(split.target).toEqual({ needs: 50, wants: 30, savings: 20 })
  })

  it('при отсутствии доходов доли равны нулю, дефицит отрицательный', () => {
    const split = budgetSplit([tx('expense', 5000, 'cafe', '2026-03-06')])
    expect(split.wantsShare).toBe(0)
    expect(split.savings).toBe(-5000)
    expect(split.savingsShare).toBe(0)
  })
})

describe('buildInsights', () => {
  it('для пустого месяца возвращает подсказку', () => {
    const insights = buildInsights([], '2026-03')
    expect(insights).toHaveLength(1)
    expect(insights[0].id).toBe('empty')
  })

  it('хвалит за достигнутую норму сбережений и показывает топ-категорию и средний чек', () => {
    const list = [
      tx('income', 100000, 'salary', '2026-03-05'),
      tx('expense', 30000, 'housing', '2026-03-03', 'Аренда'),
      tx('expense', 10000, 'cafe', '2026-03-07', 'Кофейня'),
    ]
    const insights = buildInsights(list, '2026-03')
    const byId = Object.fromEntries(insights.map((insight) => [insight.id, insight]))
    expect(byId.savings.tone).toBe('positive')
    expect(byId.savings.text).toContain('60%')
    expect(byId['top-category'].text).toContain('Жильё')
    expect(byId['top-category'].text).toContain('75%')
    expect(byId.average.text).toContain('20')
    expect(byId.average.text).toContain('30')
  })

  it('предупреждает о дефиците, росте расходов и отсутствии доходов', () => {
    const withDeficit = [
      tx('income', 10000, 'salary', '2026-03-05'),
      tx('expense', 15000, 'housing', '2026-03-03'),
    ]
    const deficit = buildInsights(withDeficit, '2026-03')
    expect(deficit.find((item) => item.id === 'savings')?.tone).toBe('warning')
    expect(deficit.find((item) => item.id === 'savings')?.text).toContain('5')

    const withGrowth = [
      tx('expense', 1000, 'cafe', '2026-02-10'),
      tx('expense', 1500, 'cafe', '2026-03-10'),
    ]
    const growth = buildInsights(withGrowth, '2026-03')
    expect(growth.find((item) => item.id === 'no-income')?.tone).toBe('warning')
    const trend = growth.find((item) => item.id === 'trend')
    expect(trend?.title).toBe('Расходы растут')
    expect(trend?.text).toContain('50')

    const withDrop = [
      tx('income', 100000, 'salary', '2026-02-05'),
      tx('expense', 20000, 'cafe', '2026-02-10'),
      tx('income', 100000, 'salary', '2026-03-05'),
      tx('expense', 10000, 'cafe', '2026-03-10'),
    ]
    const drop = buildInsights(withDrop, '2026-03')
    expect(drop.find((item) => item.id === 'trend')?.title).toBe('Расходы снижаются')
    expect(drop.find((item) => item.id === 'savings')?.tone).toBe('positive')
  })

  it('сообщает о стабильных расходах и цели по сбережениям', () => {
    const list = [
      tx('income', 100000, 'salary', '2026-02-05'),
      tx('expense', 10000, 'cafe', '2026-02-10'),
      tx('income', 100000, 'salary', '2026-03-05'),
      tx('expense', 10000, 'cafe', '2026-03-10'),
    ]
    const insights = buildInsights(list, '2026-03')
    const byId = Object.fromEntries(insights.map((insight) => [insight.id, insight]))
    expect(byId.trend.title).toBe('Расходы стабильны')
    expect(byId.savings.text).toContain('90%')
  })
})

describe('filterTransactions', () => {
  it('фильтрует по типу, ищет по комментарию и названию категории, сортирует по дате', () => {
    const list = [
      tx('expense', 500, 'cafe', '2026-03-02', 'Кофейня у дома'),
      tx('income', 100000, 'salary', '2026-03-05', 'Зарплата'),
      tx('expense', 2500, 'groceries', '2026-03-10', 'Продукты на неделю'),
    ]
    expect(filterTransactions(list, { type: 'expense', query: '' }).map((item) => item.amount)).toEqual([2500, 500])
    expect(filterTransactions(list, { type: 'all', query: 'жильё' })).toHaveLength(0)
    expect(filterTransactions(list, { type: 'all', query: 'ЖИЛЬ' }).length).toBe(0)
    expect(filterTransactions(list, { type: 'all', query: 'продукты' }).map((item) => item.amount)).toEqual([2500])
    expect(filterTransactions(list, { type: 'all', query: 'кофе' }).map((item) => item.amount)).toEqual([500])
    expect(filterTransactions(list, { type: 'income', query: '' }).map((item) => item.amount)).toEqual([100000])
  })
})

describe('round helpers', () => {
  it('округляет без артефактов плавающей точки', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3)
    expect(round1(66.666)).toBe(66.7)
  })
})
