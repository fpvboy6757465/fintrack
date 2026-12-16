import { formatMoney } from '../domain/format'
import type { CategoryTotal } from '../domain/types'
import { CategoryIcon } from './CategoryIcon'

interface Props {
  items: CategoryTotal[]
  total: number
}

const RADIUS = 70
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function CategoryDonut({ items, total }: Props) {
  const visible = items.filter((item) => item.amount > 0)
  const segments = visible.reduce<
    Array<{ item: (typeof visible)[number]; fraction: number; offset: number }>
  >((acc, item) => {
    const previous = acc.at(-1)
    const offset = previous ? previous.offset + previous.fraction : 0
    const fraction = total > 0 ? item.amount / total : 0
    return [...acc, { item, fraction, offset }]
  }, [])

  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg viewBox="0 0 200 200" role="img" aria-label={`Расходы по категориям на сумму ${formatMoney(total)}`}>
          <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="#ece6da" strokeWidth="26" />
          {segments.map(({ item, fraction, offset }) => {
            const dash = fraction * CIRCUMFERENCE
            return (
              <circle
                key={item.category.id}
                cx="100"
                cy="100"
                r={RADIUS}
                fill="none"
                stroke={item.category.color}
                strokeWidth="26"
                strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                strokeDashoffset={-offset * CIRCUMFERENCE}
                transform="rotate(-90 100 100)"
                strokeLinecap="butt"
              />
            )
          })}
        </svg>
        <div className="donut__center">
          <span>Расходы</span>
          <strong>{formatMoney(total)}</strong>
        </div>
      </div>
      <ul className="legend">
        {visible.length === 0 && <li className="legend__empty">Расходов пока нет</li>}
        {visible.map((item) => (
          <li key={item.category.id} className="legend__item">
            <CategoryIcon category={item.category} size="sm" />
            <span className="legend__name">{item.category.name}</span>
            <span className="legend__share">{Math.round(item.share)}%</span>
            <span className="legend__amount">{formatMoney(item.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
