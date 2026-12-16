import { useMemo, useState } from 'react'
import { filterTransactions } from '../domain/analytics'
import { getCategory } from '../domain/categories'
import { formatDateShort, formatMoney } from '../domain/format'
import type { Transaction } from '../domain/types'
import { CategoryIcon } from './CategoryIcon'
import { IconSearch, IconTrash } from './icons'

interface Props {
  transactions: Transaction[]
  onDelete: (id: string) => void
  compact?: boolean
}

export function TransactionList({ transactions, onDelete, compact = false }: Props) {
  const [type, setType] = useState<'all' | 'income' | 'expense'>('all')
  const [query, setQuery] = useState('')

  const visible = useMemo(
    () => filterTransactions(transactions, { type, query }),
    [transactions, type, query],
  )

  const limited = compact ? visible.slice(0, 5) : visible

  return (
    <div className="tx-list">
      {!compact && (
        <div className="tx-toolbar">
          <div className="segmented segmented--small" role="group" aria-label="Фильтр по типу">
            {(
              [
                ['all', 'Все'],
                ['income', 'Доходы'],
                ['expense', 'Расходы'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={type === value ? 'is-active' : ''}
                aria-pressed={type === value}
                onClick={() => setType(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="search">
            <IconSearch />
            <span className="sr-only">Поиск по операциям</span>
            <input
              type="search"
              placeholder="Поиск по категории или комментарию"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
      )}

      {limited.length === 0 ? (
        <div className="empty-inline">
          <p>{transactions.length === 0 ? 'Операций пока нет.' : 'Ничего не найдено.'}</p>
          <span>
            {transactions.length === 0
              ? 'Нажмите «Добавить операцию», чтобы начать вести учёт.'
              : 'Попробуйте изменить фильтр или поисковый запрос.'}
          </span>
        </div>
      ) : (
        <ul className="tx-items">
          {limited.map((transaction) => {
            const category = getCategory(transaction.categoryId)
            return (
              <li key={transaction.id} className="tx-item">
                <CategoryIcon category={category} />
                <div className="tx-item__main">
                  <strong>{category.name}</strong>
                  <span>
                    {formatDateShort(transaction.date)} · {transaction.note || 'Без комментария'}
                  </span>
                </div>
                <strong
                  className={`tx-item__amount tx-item__amount--${transaction.type}`}
                >
                  {transaction.type === 'income' ? '+' : '−'}
                  {formatMoney(transaction.amount)}
                </strong>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  aria-label={`Удалить операцию ${category.name} на ${formatMoney(transaction.amount)}`}
                  onClick={() => onDelete(transaction.id)}
                >
                  <IconTrash />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {compact && visible.length > 5 && (
        <p className="tx-list__more">Показаны 5 из {visible.length} операций за месяц</p>
      )}
    </div>
  )
}
