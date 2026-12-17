import { addMonths, currentMonth } from '../domain/format'
import { round2 } from '../domain/analytics'
import type { FinanceState, Transaction, TransactionInput, TxType } from '../domain/types'

export const STORAGE_KEY = 'fintrack.state.v1'
export const STATE_VERSION = 1

export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function getBrowserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function createEmptyState(): FinanceState {
  return { version: STATE_VERSION, isDemo: false, transactions: [] }
}

export function createTransaction(
  input: TransactionInput,
  id: string,
  createdAt: number,
): Transaction {
  return {
    id,
    type: input.type,
    amount: round2(input.amount),
    categoryId: input.categoryId,
    date: input.date,
    note: input.note?.trim() ?? '',
    createdAt,
  }
}

interface MonthProfile {
  salary: number
  freelance: number
  housing: number
  groceries: number[]
  transport: number
  utilities: number
  health: number
  education: number
  cafes: number[]
  entertainment: number
  shopping: number
  travel: number
}

// Относительные смещения месяцев: -5 … 0 (текущий). Суммы в рублях.
const DEMO_PROFILES: MonthProfile[] = [
  {
    salary: 175000,
    freelance: 0,
    housing: 50000,
    groceries: [7000, 5100, 3600],
    transport: 4100,
    utilities: 3500,
    health: 0,
    education: 0,
    cafes: [2200, 1400],
    entertainment: 2500,
    shopping: 8500,
    travel: 0,
  },
  {
    salary: 175000,
    freelance: 22000,
    housing: 50000,
    groceries: [7300, 4800, 4100],
    transport: 4300,
    utilities: 3600,
    health: 3500,
    education: 0,
    cafes: [2600, 1600],
    entertainment: 3200,
    shopping: 6400,
    travel: 0,
  },
  {
    salary: 190000,
    freelance: 0,
    housing: 52000,
    groceries: [7600, 5200, 3900],
    transport: 4500,
    utilities: 3700,
    health: 0,
    education: 0,
    cafes: [2400, 1800],
    entertainment: 4500,
    shopping: 9200,
    travel: 38000,
  },
  {
    salary: 185000,
    freelance: 28000,
    housing: 52000,
    groceries: [7100, 5000, 3700],
    transport: 4200,
    utilities: 3800,
    health: 2800,
    education: 12000,
    cafes: [2100, 1300],
    entertainment: 2800,
    shopping: 5800,
    travel: 0,
  },
  {
    salary: 185000,
    freelance: 18000,
    housing: 52000,
    groceries: [7800, 5300, 4100],
    transport: 4600,
    utilities: 3900,
    health: 0,
    education: 12000,
    cafes: [2900, 1900],
    entertainment: 3600,
    shopping: 11200,
    travel: 0,
  },
  {
    salary: 185000,
    freelance: 0,
    housing: 52000,
    groceries: [6400, 3200, 2100],
    transport: 4400,
    utilities: 3900,
    health: 2400,
    education: 12000,
    cafes: [1450, 900],
    entertainment: 2800,
    shopping: 6900,
    travel: 0,
  },
]

/** Детерминированный набор демо-операций за последние 6 месяцев. */
export function seedDemo(now: Date = new Date()): FinanceState {
  const baseMonth = currentMonth(now)
  const transactions: Transaction[] = []
  let sequence = 0

  const add = (
    monthOffset: number,
    day: number,
    type: TxType,
    amount: number,
    categoryId: string,
    note: string,
  ) => {
    if (amount <= 0) return
    const month = addMonths(baseMonth, monthOffset)
    const safeDay = monthOffset === 0 ? Math.max(1, Math.min(day, now.getDate())) : day
    const date = `${month}-${String(safeDay).padStart(2, '0')}`
    const [year, monthNumber] = month.split('-').map(Number)
    const createdAt = Date.UTC(year, monthNumber - 1, safeDay) + sequence
    sequence += 1
    transactions.push({
      id: `demo-${String(sequence).padStart(3, '0')}`,
      type,
      amount: round2(amount),
      categoryId,
      date,
      note,
      createdAt,
    })
  }

  DEMO_PROFILES.forEach((profile, index) => {
    const offset = index - (DEMO_PROFILES.length - 1)
    add(offset, 5, 'income', profile.salary, 'salary', 'Зарплата')
    add(offset, 20, 'income', profile.freelance, 'freelance', 'Фриланс-проект')
    add(offset, 3, 'expense', profile.housing, 'housing', 'Аренда квартиры')
    profile.groceries.forEach((amount, groceryIndex) => {
      add(
        offset,
        [4, 12, 22][groceryIndex] ?? 25,
        'expense',
        amount,
        'groceries',
        ['Продукты на неделю', 'Продукты и быт', 'Быстрый закуп'][groceryIndex] ?? 'Продукты',
      )
    })
    add(offset, 6, 'expense', Math.round(profile.transport * 0.45), 'transport', 'Метро')
    add(offset, 18, 'expense', profile.transport - Math.round(profile.transport * 0.45), 'transport', 'Такси')
    add(offset, 8, 'expense', profile.utilities, 'utilities', 'Связь и ЖКХ')
    add(offset, 14, 'expense', profile.health, 'health', 'Аптека и врачи')
    add(offset, 10, 'expense', profile.education, 'education', 'Курс английского')
    profile.cafes.forEach((amount, cafeIndex) => {
      add(
        offset,
        [7, 15][cafeIndex] ?? 16,
        'expense',
        amount,
        'cafe',
        cafeIndex === 0 ? 'Кофейня' : 'Ужин с друзьями',
      )
    })
    add(offset, 16, 'expense', profile.entertainment, 'entertainment', 'Кино и подписки')
    add(offset, 13, 'expense', profile.shopping, 'shopping', 'Покупки')
    add(offset, 9, 'expense', profile.travel, 'travel', 'Поездка в Казань')
  })

  return { version: STATE_VERSION, isDemo: true, transactions }
}

function isValidTransaction(value: unknown): value is Transaction {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    (candidate.type === 'income' || candidate.type === 'expense') &&
    typeof candidate.amount === 'number' &&
    Number.isFinite(candidate.amount) &&
    candidate.amount > 0 &&
    typeof candidate.categoryId === 'string' &&
    typeof candidate.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) &&
    typeof candidate.note === 'string' &&
    typeof candidate.createdAt === 'number'
  )
}

function parseState(raw: string): FinanceState | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const candidate = parsed as Record<string, unknown>
    if (candidate.version !== STATE_VERSION || !Array.isArray(candidate.transactions)) return null
    if (!candidate.transactions.every(isValidTransaction)) return null
    return {
      version: STATE_VERSION,
      isDemo: candidate.isDemo === true,
      transactions: candidate.transactions,
    }
  } catch {
    return null
  }
}

/**
 * Offline-first: данные всегда читаются из локального хранилища.
 * При первом запуске (или повреждённых данных) возвращается пустой журнал:
 * баланс 0 ₽, демо включается только явной кнопкой.
 */
export function loadState(
  storage: KeyValueStorage | null = getBrowserStorage(),
  _now: Date = new Date(),
): FinanceState {
  if (!storage) return createEmptyState()
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return createEmptyState()
    return parseState(raw) ?? createEmptyState()
  } catch {
    return createEmptyState()
  }
}

export function saveState(
  state: FinanceState,
  storage: KeyValueStorage | null = getBrowserStorage(),
): void {
  if (!storage) return
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Переполнение квоты или приватный режим: приложение продолжает работать в памяти.
  }
}

export function clearState(storage: KeyValueStorage | null = getBrowserStorage()): void {
  if (!storage) return
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
