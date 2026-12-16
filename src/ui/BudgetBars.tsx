import { formatMoney, formatPercent } from '../domain/format'
import type { BudgetSplit } from '../domain/types'

interface Props {
  split: BudgetSplit
}

export function BudgetBars({ split }: Props) {
  const rows = [
    {
      key: 'needs',
      label: 'Обязательные',
      hint: 'жильё, продукты, транспорт, здоровье',
      amount: split.needs,
      share: split.needsShare,
      target: split.target.needs,
      color: 'var(--forest)',
    },
    {
      key: 'wants',
      label: 'Желания',
      hint: 'кафе, развлечения, покупки',
      amount: split.wants,
      share: split.wantsShare,
      target: split.target.wants,
      color: 'var(--coral)',
    },
    {
      key: 'savings',
      label: 'Сбережения',
      hint: 'доходы минус расходы',
      amount: split.savings,
      share: split.savingsShare,
      target: split.target.savings,
      color: 'var(--lime-strong)',
    },
  ]

  return (
    <div className="budget-bars">
      {rows.map((row) => (
        <div className="budget-row" key={row.key}>
          <div className="budget-row__head">
            <div>
              <strong>{row.label}</strong>
              <span>{row.hint}</span>
            </div>
            <div className="budget-row__numbers">
              <strong>{formatMoney(row.amount)}</strong>
              <span>
                {formatPercent(row.share, 1)} · цель {row.target}%
              </span>
            </div>
          </div>
          <div
            className="budget-row__track"
            role="progressbar"
            aria-label={`${row.label}: ${formatPercent(row.share, 1)} при цели ${row.target}%`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(Math.min(100, Math.max(0, row.share)))}
          >
            <div
              className="budget-row__fill"
              style={{
                width: `${Math.min(100, Math.max(0, row.share))}%`,
                background: row.color,
              }}
            />
            <i className="budget-row__target" style={{ left: `${row.target}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}
