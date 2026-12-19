import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { categoriesFor } from '../domain/categories'
import { todayIso } from '../domain/format'
import type { TransactionInput, TxType } from '../domain/types'
import { CategoryIcon } from './CategoryIcon'
import { IconClose } from './icons'

interface Props {
  initialType?: TxType
  initialDate?: string
  onClose: () => void
  onSubmit: (input: TransactionInput) => void
}

interface FormErrors {
  amount?: string
  categoryId?: string
  date?: string
}

export function TransactionForm({ initialType = 'expense', initialDate, onClose, onSubmit }: Props) {
  const [type, setType] = useState<TxType>(initialType)
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(initialDate ?? todayIso())
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})

  const categories = useMemo(() => categoriesFor(type), [type])

  const switchType = (next: TxType) => {
    setType(next)
    setCategoryId('')
    setErrors((previous) => ({ ...previous, categoryId: undefined }))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}
    const parsed = Number(amount.replace(',', '.').trim())

    if (!amount.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      nextErrors.amount = 'Введите сумму больше нуля'
    } else if (parsed > 1_000_000_000) {
      nextErrors.amount = 'Слишком большая сумма'
    }

    if (!categoryId || !categories.some((category) => category.id === categoryId)) {
      nextErrors.categoryId = 'Выберите категорию'
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) {
      nextErrors.date = 'Укажите дату'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({
      type,
      amount: Math.round(parsed * 100) / 100,
      categoryId,
      date,
      note,
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-form-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal__head">
          <div>
            <span className="eyebrow">Новая запись</span>
            <h2 id="transaction-form-title">Добавить операцию</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Закрыть форму" onClick={onClose}>
            <IconClose />
          </button>
        </header>

        <form className="form" onSubmit={submit} noValidate>
          <div className="segmented" role="group" aria-label="Тип операции">
            <button
              type="button"
              className={type === 'expense' ? 'is-active segmented--expense' : ''}
              aria-pressed={type === 'expense'}
              onClick={() => switchType('expense')}
            >
              Расход
            </button>
            <button
              type="button"
              className={type === 'income' ? 'is-active segmented--income' : ''}
              aria-pressed={type === 'income'}
              onClick={() => switchType('income')}
            >
              Доход
            </button>
          </div>

          <label className="field">
            <span>Сумма, ₽</span>
            <input
              className="field__amount"
              name="amount"
              aria-label="Сумма, ₽"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              autoFocus
              value={amount}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'amount-error' : undefined}
              onChange={(event) => setAmount(event.target.value)}
            />
            <i>₽</i>
            {errors.amount && (
              <small id="amount-error" className="field__error" role="alert">
                {errors.amount}
              </small>
            )}
          </label>

          <div className="field">
            <span id="category-label">Категория</span>
            <div
              className="category-picker"
              role="radiogroup"
              aria-labelledby="category-label"
              aria-invalid={Boolean(errors.categoryId)}
            >
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  aria-checked={categoryId === category.id}
                  className={`category-chip${categoryId === category.id ? ' is-active' : ''}`}
                  style={{ '--chip-color': category.color } as CSSProperties}
                  onClick={() => {
                    setCategoryId(category.id)
                    setErrors((previous) => ({ ...previous, categoryId: undefined }))
                  }}
                >
                  <CategoryIcon category={category} size="sm" />
                  {category.name}
                </button>
              ))}
            </div>
            {errors.categoryId && (
              <small className="field__error" role="alert">
                {errors.categoryId}
              </small>
            )}
          </div>

          <div className="form__row">
            <label className="field">
              <span>Дата</span>
              <input
                type="date"
                name="date"
                value={date}
                aria-invalid={Boolean(errors.date)}
                onChange={(event) => setDate(event.target.value)}
              />
              {errors.date && (
                <small className="field__error" role="alert">
                  {errors.date}
                </small>
              )}
            </label>
            <label className="field">
              <span>Комментарий</span>
              <input
                type="text"
                name="note"
                maxLength={80}
                autoComplete="off"
                placeholder="Например, продукты"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
          </div>

          <div className="form__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="btn btn--primary">
              Сохранить операцию
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
