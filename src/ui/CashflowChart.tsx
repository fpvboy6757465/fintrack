import { formatMoney, monthLabel } from '../domain/format'
import type { MonthPoint } from '../domain/types'

interface Props {
  points: MonthPoint[]
}

export function CashflowChart({ points }: Props) {
  const max = Math.max(1, ...points.flatMap((point) => [point.income, point.expenses]))
  const description = points
    .map(
      (point) =>
        `${monthLabel(point.month)}: доходы ${formatMoney(point.income)}, расходы ${formatMoney(point.expenses)}`,
    )
    .join('; ')

  return (
    <div className="cashflow">
      <div className="cashflow__legend" aria-hidden="true">
        <span>
          <i className="dot dot--income" /> Доходы
        </span>
        <span>
          <i className="dot dot--expense" /> Расходы
        </span>
      </div>
      <div className="cashflow__plot" role="img" aria-label={`Динамика доходов и расходов. ${description}`}>
        {[100, 50, 0].map((line) => (
          <div key={line} className="cashflow__grid" style={{ bottom: `${line}%` }}>
            <span>{line === 0 ? '0' : `${Math.round((max * line) / 100 / 1000)}к`}</span>
          </div>
        ))}
        <div className="cashflow__bars">
          {points.map((point) => (
            <div className="cashflow__group" key={point.month}>
              <div className="cashflow__pair">
                <div
                  className="cashflow__bar cashflow__bar--income"
                  style={{ height: `${Math.max(2, (point.income / max) * 100)}%` }}
                  title={`${monthLabel(point.month)} · доходы ${formatMoney(point.income)}`}
                />
                <div
                  className="cashflow__bar cashflow__bar--expense"
                  style={{ height: `${Math.max(2, (point.expenses / max) * 100)}%` }}
                  title={`${monthLabel(point.month)} · расходы ${formatMoney(point.expenses)}`}
                />
              </div>
              <span className="cashflow__label">{point.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
