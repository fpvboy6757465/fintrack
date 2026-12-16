import { useCallback, useEffect, useState } from 'react'
import {
  clearState,
  createEmptyState,
  createTransaction,
  loadState,
  saveState,
  seedDemo,
} from '../data/financeRepository'
import type { FinanceState, TransactionInput } from '../domain/types'

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export interface FinanceApi {
  state: FinanceState
  addTransaction: (input: TransactionInput) => void
  deleteTransaction: (id: string) => void
  clearAll: () => void
  loadDemo: () => void
}

export function useFinance(): FinanceApi {
  const [state, setState] = useState<FinanceState>(() => loadState())

  useEffect(() => {
    saveState(state)
  }, [state])

  const addTransaction = useCallback((input: TransactionInput) => {
    const transaction = createTransaction(input, newId(), Date.now())
    setState((previous) => ({
      ...previous,
      transactions: [...previous.transactions, transaction],
    }))
  }, [])

  const deleteTransaction = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      transactions: previous.transactions.filter((transaction) => transaction.id !== id),
    }))
  }, [])

  const clearAll = useCallback(() => {
    clearState()
    setState(createEmptyState())
  }, [])

  const loadDemo = useCallback(() => {
    setState(seedDemo())
  }, [])

  return { state, addTransaction, deleteTransaction, clearAll, loadDemo }
}
