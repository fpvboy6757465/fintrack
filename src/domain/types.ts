export type TxType = 'income' | 'expense'
export type CategoryGroup = 'need' | 'want' | 'income'

export interface Category {
  id: string
  name: string
  type: TxType
  group: CategoryGroup
  color: string
  icon: string
}

export interface Transaction {
  id: string
  type: TxType
  amount: number
  categoryId: string
  /** Дата в формате YYYY-MM-DD. */
  date: string
  note: string
  createdAt: number
}

export interface TransactionInput {
  type: TxType
  amount: number
  categoryId: string
  date: string
  note?: string
}

export interface FinanceState {
  version: number
  isDemo: boolean
  transactions: Transaction[]
}

export interface MonthSummary {
  income: number
  expenses: number
  balance: number
  savings: number
  savingsRate: number
}

export interface CategoryTotal {
  category: Category
  amount: number
  share: number
}

export interface MonthPoint {
  month: string
  label: string
  income: number
  expenses: number
  balance: number
}

export interface BudgetSplit {
  needs: number
  wants: number
  savings: number
  needsShare: number
  wantsShare: number
  savingsShare: number
  target: { needs: number; wants: number; savings: number }
}

export interface Insight {
  id: string
  title: string
  text: string
  tone: 'positive' | 'warning' | 'neutral'
}
