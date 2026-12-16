import { CATEGORIES, OTHER_CATEGORY } from './categories'
import { addMonths, formatMoney, formatPercent, monthKey, monthLabel } from './format'
import type {
  BudgetSplit,
  Category,
  CategoryTotal,
  Insight,
  MonthPoint,
  MonthSummary,
  Transaction,
  TxType,
} from './types'

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10
}

export function filterByMonth(transactions: Transaction[], month: string): Transaction[] {
  return transactions.filter((transaction) => monthKey(transaction.date) === month)
}

export function summarize(transactions: Transaction[]): MonthSummary {
  let income = 0
  let expenses = 0
  for (const transaction of transactions) {
    if (transaction.type === 'income') income += transaction.amount
    else expenses += transaction.amount
  }
  income = round2(income)
  expenses = round2(expenses)
  const balance = round2(income - expenses)
  return {
    income,
    expenses,
    balance,
    savings: Math.max(balance, 0),
    savingsRate: income > 0 ? round1((balance / income) * 100) : 0,
  }
}

export function expensesByCategory(
  transactions: Transaction[],
  categories: Category[] = CATEGORIES,
): CategoryTotal[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const totals = new Map<string, number>()
  let total = 0

  for (const transaction of transactions) {
    if (transaction.type !== 'expense') continue
    totals.set(transaction.categoryId, (totals.get(transaction.categoryId) ?? 0) + transaction.amount)
    total += transaction.amount
  }

  return Array.from(totals.entries())
    .map(([categoryId, amount]) => ({
      category: byId.get(categoryId) ?? OTHER_CATEGORY,
      amount: round2(amount),
      share: total > 0 ? round1((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount || a.category.name.localeCompare(b.category.name, 'ru'))
}

/** Оставляет top-(limit-1) категорий, остальные сворачивает в «Остальное». */
export function groupOther(items: CategoryTotal[], limit = 6): CategoryTotal[] {
  if (items.length <= limit) return items
  const head = items.slice(0, limit - 1)
  const rest = items.slice(limit - 1)
  const restAmount = rest.reduce((sum, item) => sum + item.amount, 0)
  const total = items.reduce((sum, item) => sum + item.amount, 0)
  return [
    ...head,
    {
      category: OTHER_CATEGORY,
      amount: round2(restAmount),
      share: total > 0 ? round1((restAmount / total) * 100) : 0,
    },
  ]
}

export function monthlySeries(
  transactions: Transaction[],
  endMonth: string,
  count = 6,
): MonthPoint[] {
  const months = Array.from({ length: count }, (_, index) =>
    addMonths(endMonth, index - (count - 1)),
  )
  const totals = new Map(months.map((month) => [month, { income: 0, expenses: 0 }]))

  for (const transaction of transactions) {
    const bucket = totals.get(monthKey(transaction.date))
    if (!bucket) continue
    if (transaction.type === 'income') bucket.income += transaction.amount
    else bucket.expenses += transaction.amount
  }

  return months.map((month) => {
    const bucket = totals.get(month) ?? { income: 0, expenses: 0 }
    return {
      month,
      label: monthLabel(month, true),
      income: round2(bucket.income),
      expenses: round2(bucket.expenses),
      balance: round2(bucket.income - bucket.expenses),
    }
  })
}

export function budgetSplit(
  transactions: Transaction[],
  categories: Category[] = CATEGORIES,
): BudgetSplit {
  const byId = new Map(categories.map((category) => [category.id, category]))
  let income = 0
  let needs = 0
  let wants = 0

  for (const transaction of transactions) {
    if (transaction.type === 'income') {
      income += transaction.amount
      continue
    }
    const group = byId.get(transaction.categoryId)?.group ?? 'want'
    if (group === 'need') needs += transaction.amount
    else wants += transaction.amount
  }

  income = round2(income)
  needs = round2(needs)
  wants = round2(wants)
  const savings = round2(income - needs - wants)
  const share = (value: number) => (income > 0 ? round1((value / income) * 100) : 0)

  return {
    needs,
    wants,
    savings,
    needsShare: share(needs),
    wantsShare: share(wants),
    savingsShare: share(savings),
    target: { needs: 50, wants: 30, savings: 20 },
  }
}

export function buildInsights(
  allTransactions: Transaction[],
  month: string,
  categories: Category[] = CATEGORIES,
): Insight[] {
  const monthly = filterByMonth(allTransactions, month)
  if (monthly.length === 0) {
    return [
      {
        id: 'empty',
        title: 'Нет данных за месяц',
        text: 'Добавьте операции или переключитесь на другой месяц — аналитика появится сразу.',
        tone: 'neutral',
      },
    ]
  }

  const summary = summarize(monthly)
  const previous = summarize(filterByMonth(allTransactions, addMonths(month, -1)))
  const insights: Insight[] = []

  if (summary.income > 0) {
    if (summary.savingsRate >= 20) {
      insights.push({
        id: 'savings',
        title: 'Норма сбережений',
        text: `Вы сохраняете ${formatPercent(summary.savingsRate)} дохода — это не ниже цели 20%.`,
        tone: 'positive',
      })
    } else if (summary.balance >= 0) {
      insights.push({
        id: 'savings',
        title: 'Норма сбережений',
        text: `Сейчас ${formatPercent(summary.savingsRate)} дохода. Цель — 20%: осталось ${formatMoney(
          Math.max(0, summary.income * 0.2 - summary.balance),
        )}.`,
        tone: 'neutral',
      })
    } else {
      insights.push({
        id: 'savings',
        title: 'Дефицит месяца',
        text: `Расходы превышают доходы на ${formatMoney(Math.abs(summary.balance))}.`,
        tone: 'warning',
      })
    }
  } else {
    insights.push({
      id: 'no-income',
      title: 'Нет доходов',
      text: `За месяц расходы составили ${formatMoney(summary.expenses)}. Добавьте доход, чтобы увидеть норму сбережений.`,
      tone: 'warning',
    })
  }

  const top = expensesByCategory(monthly, categories)[0]
  if (top) {
    insights.push({
      id: 'top-category',
      title: 'Крупнейшая категория',
      text: `${top.category.name} — ${formatPercent(top.share)} расходов, или ${formatMoney(top.amount)}.`,
      tone: 'neutral',
    })
  }

  if (previous.expenses > 0) {
    const delta = ((summary.expenses - previous.expenses) / previous.expenses) * 100
    if (Math.abs(delta) < 0.5) {
      insights.push({
        id: 'trend',
        title: 'Расходы стабильны',
        text: 'Сумма расходов почти не изменилась к прошлому месяцу.',
        tone: 'neutral',
      })
    } else if (delta > 0) {
      insights.push({
        id: 'trend',
        title: 'Расходы растут',
        text: `К прошлому месяцу расходы выросли на ${formatPercent(delta, 1)}.`,
        tone: 'warning',
      })
    } else {
      insights.push({
        id: 'trend',
        title: 'Расходы снижаются',
        text: `К прошлому месяцу расходы снизились на ${formatPercent(Math.abs(delta), 1)}.`,
        tone: 'positive',
      })
    }
  }

  const expenses = monthly.filter((transaction) => transaction.type === 'expense')
  if (expenses.length > 0) {
    const total = expenses.reduce((sum, transaction) => sum + transaction.amount, 0)
    const largest = expenses.reduce((max, transaction) => Math.max(max, transaction.amount), 0)
    insights.push({
      id: 'average',
      title: 'Средний чек',
      text: `${formatMoney(total / expenses.length)} за операцию, крупнейшая — ${formatMoney(largest)}.`,
      tone: 'neutral',
    })
  }

  return insights
}

export interface TransactionFilter {
  type: 'all' | TxType
  query: string
}

export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilter,
  categories: Category[] = CATEGORIES,
): Transaction[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const query = filter.query.trim().toLowerCase()

  return transactions
    .filter((transaction) => {
      if (filter.type !== 'all' && transaction.type !== filter.type) return false
      if (!query) return true
      const categoryName = (byId.get(transaction.categoryId) ?? OTHER_CATEGORY).name.toLowerCase()
      return transaction.note.toLowerCase().includes(query) || categoryName.includes(query)
    })
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
}
