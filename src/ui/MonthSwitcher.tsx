import { currentMonth, monthLabel } from '../domain/format'
import { IconChevronLeft, IconChevronRight } from './icons'

interface Props {
  month: string
  onChange: (month: string) => void
}

export function MonthSwitcher({ month, onChange }: Props) {
  const isCurrent = month >= currentMonth()
  return (
    <div className="month-switcher" role="group" aria-label="Выбор месяца">
      <button
        type="button"
        className="icon-btn"
        aria-label="Предыдущий месяц"
        onClick={() => onChange(prevMonth(month))}
      >
        <IconChevronLeft />
      </button>
      <span className="month-switcher__label" aria-live="polite">
        {monthLabel(month)}
      </span>
      <button
        type="button"
        className="icon-btn"
        aria-label="Следующий месяц"
        disabled={isCurrent}
        onClick={() => onChange(nextMonth(month))}
      >
        <IconChevronRight />
      </button>
    </div>
  )
}

function prevMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 2, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function nextMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}
