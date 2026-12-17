import { describe, expect, it } from 'vitest'
import {
  STORAGE_KEY,
  clearState,
  createEmptyState,
  createTransaction,
  getBrowserStorage,
  loadState,
  saveState,
  seedDemo,
  type KeyValueStorage,
} from './financeRepository'
import { addMonths, currentMonth } from '../domain/format'

class MemoryStorage implements KeyValueStorage {
  private data = new Map<string, string>()
  getItem(key: string): string | null {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value)
  }
  removeItem(key: string): void {
    this.data.delete(key)
  }
}

const NOW = new Date(2026, 11, 16)

describe('seedDemo', () => {
  it('детерминированно создаёт операции за 6 месяцев', () => {
    const first = seedDemo(NOW)
    const second = seedDemo(NOW)
    expect(first).toEqual(second)
    expect(first.isDemo).toBe(true)
    expect(first.transactions.length).toBeGreaterThan(50)

    const months = new Set(first.transactions.map((item) => item.date.slice(0, 7)))
    expect(months.size).toBe(6)
    expect(months.has(currentMonth(NOW))).toBe(true)
    expect(months.has(addMonths(currentMonth(NOW), -5))).toBe(true)

    const today = first.transactions.filter((item) => item.date.startsWith('2026-12'))
    expect(today.every((item) => Number(item.date.slice(8, 10)) <= 16)).toBe(true)
    expect(first.transactions.every((item) => item.amount > 0)).toBe(true)
    expect(first.transactions.some((item) => item.type === 'income')).toBe(true)
    expect(first.transactions.some((item) => item.type === 'expense')).toBe(true)
  })
})

describe('createTransaction', () => {
  it('округляет сумму, обрезает комментарий и заполняет поля', () => {
    const created = createTransaction(
      { type: 'expense', amount: 123.456, categoryId: 'cafe', date: '2026-03-10', note: '  Кофе  ' },
      'id-1',
      42,
    )
    expect(created).toEqual({
      id: 'id-1',
      type: 'expense',
      amount: 123.46,
      categoryId: 'cafe',
      date: '2026-03-10',
      note: 'Кофе',
      createdAt: 42,
    })
    const withoutNote = createTransaction(
      { type: 'income', amount: 100, categoryId: 'salary', date: '2026-03-05' },
      'id-2',
      43,
    )
    expect(withoutNote.note).toBe('')
  })
})

describe('loadState / saveState', () => {
  it('первый запуск возвращает пустой журнал с нулевым балансом', () => {
    const storage = new MemoryStorage()
    const state = loadState(storage, NOW)
    expect(state).toEqual(createEmptyState())
    expect(state.isDemo).toBe(false)
    expect(state.transactions).toHaveLength(0)
  })

  it('сохраняет и читает пользовательские данные', () => {
    const storage = new MemoryStorage()
    const state = createEmptyState()
    state.isDemo = false
    state.transactions = [
      createTransaction(
        { type: 'expense', amount: 450, categoryId: 'cafe', date: '2026-12-01', note: 'Обед' },
        'tx-1',
        100,
      ),
    ]
    saveState(state, storage)
    expect(storage.getItem(STORAGE_KEY)).toContain('tx-1')
    expect(loadState(storage, NOW)).toEqual(state)
  })

  it('возвращает пустой журнал при повреждённом JSON или неверной схеме', () => {
    const broken = new MemoryStorage()
    broken.setItem(STORAGE_KEY, '{oops')
    expect(loadState(broken, NOW)).toEqual(createEmptyState())

    const wrongVersion = new MemoryStorage()
    wrongVersion.setItem(STORAGE_KEY, JSON.stringify({ version: 99, isDemo: false, transactions: [] }))
    expect(loadState(wrongVersion, NOW)).toEqual(createEmptyState())

    const badTransaction = new MemoryStorage()
    badTransaction.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        isDemo: false,
        transactions: [{ type: 'expense', amount: -5, categoryId: 'cafe', date: '2026-12-01', note: '', createdAt: 1 }],
      }),
    )
    expect(loadState(badTransaction, NOW)).toEqual(createEmptyState())
  })

  it('не падает, если хранилище бросает исключения', () => {
    const throwing: KeyValueStorage = {
      getItem() {
        throw new Error('quota')
      },
      setItem() {
        throw new Error('quota')
      },
      removeItem() {
        throw new Error('quota')
      },
    }
    const state = loadState(throwing, NOW)
    expect(state).toEqual(createEmptyState())
    expect(() => saveState(state, throwing)).not.toThrow()
    expect(() => clearState(throwing)).not.toThrow()
  })

  it('clearState удаляет сохранённые данные', () => {
    const storage = new MemoryStorage()
    saveState(seedDemo(NOW), storage)
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
    clearState(storage)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('getBrowserStorage возвращает localStorage в браузерном окружении', () => {
    expect(getBrowserStorage()).toBe(localStorage)
  })

  it('работает без хранилища (SSR/приватный режим)', () => {
    expect(loadState(null, NOW)).toEqual(createEmptyState())
    expect(createEmptyState()).toEqual({ version: 1, isDemo: false, transactions: [] })
    expect(() => saveState(createEmptyState(), null)).not.toThrow()
    expect(() => clearState(null)).not.toThrow()
  })
})
