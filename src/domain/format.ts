const MONTHS_LONG = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

const MONTHS_SHORT = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']

/** 'YYYY-MM' из даты 'YYYY-MM-DD'. */
export function monthKey(date: string): string {
  return date.slice(0, 7)
}

export function currentMonth(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function todayIso(now: Date = new Date()): string {
  return `${currentMonth(now)}-${String(now.getDate()).padStart(2, '0')}`
}

export function addMonths(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(month: string, short = false): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const name = (short ? MONTHS_SHORT : MONTHS_LONG)[monthNumber - 1] ?? month
  return short ? name : `${name} ${year}`
}

export function formatMoney(value: number, options: { sign?: boolean } = {}): string {
  const rounded = Math.round(value * 100) / 100
  const absolute = Math.abs(rounded)
  const hasFraction = Math.abs(absolute - Math.round(absolute)) > 0.005
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absolute)
  const sign = options.sign && rounded !== 0 ? (rounded > 0 ? '+' : '−') : rounded < 0 ? '−' : ''
  const separator = options.sign ? '' : ''
  return `${separator}${sign}${formatted}\u00A0₽`
}

export function formatPercent(value: number, digits = 0): string {
  const rounded = Number(value.toFixed(digits))
  const sign = rounded < 0 ? '−' : ''
  return `${sign}${Math.abs(rounded).toFixed(digits).replace('.', ',')}%`
}

export function formatSignedPercent(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits))
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : ''
  return `${sign}${Math.abs(rounded).toFixed(digits).replace('.', ',')}%`
}

export function formatDateLong(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  const monthName = (MONTHS_LONG[month - 1] ?? '').toLowerCase()
  return `${day} ${monthName} ${year}`
}

export function formatDateShort(date: string): string {
  const [, month, day] = date.split('-')
  return `${day}.${month}`
}
