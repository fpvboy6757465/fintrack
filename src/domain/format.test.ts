import { describe, expect, it } from 'vitest'
import {
  addMonths,
  currentMonth,
  formatDateLong,
  formatDateShort,
  formatMoney,
  formatPercent,
  formatSignedPercent,
  monthKey,
  monthLabel,
  todayIso,
} from './format'

const nbsp = '\u00A0'

describe('formatMoney', () => {
  it('форматирует целые и дробные суммы с разделителями тысяч', () => {
    const integer = formatMoney(125000)
    expect(integer).toContain('125')
    expect(integer).toContain('000')
    expect(integer.endsWith(`${nbsp}₽`)).toBe(true)
    expect(integer).not.toContain(',')
    expect(formatMoney(1234.5)).toMatch(/1\s234,5/)
  })

  it('показывает минус для отрицательного баланса и плюс по запросу', () => {
    expect(formatMoney(-500)).toMatch(/^−500/)
    expect(formatMoney(0)).toMatch(/^0/)
    expect(formatMoney(500, { sign: true })).toMatch(/^\+500/)
    expect(formatMoney(-500, { sign: true })).toMatch(/^−500/)
    expect(formatMoney(0, { sign: true })).toMatch(/^0/)
  })
})

describe('formatPercent', () => {
  it('форматирует проценты со знаком и запятой', () => {
    expect(formatPercent(12.345, 1)).toBe('12,3%')
    expect(formatPercent(-12.345, 1)).toBe('−12,3%')
    expect(formatPercent(0)).toBe('0%')
    expect(formatSignedPercent(5)).toBe('+5,0%')
    expect(formatSignedPercent(-5)).toBe('−5,0%')
  })
})

describe('даты и месяцы', () => {
  it('извлекает месяц и текущую дату', () => {
    expect(monthKey('2026-03-14')).toBe('2026-03')
    expect(currentMonth(new Date(2026, 0, 9))).toBe('2026-01')
    expect(todayIso(new Date(2026, 2, 5))).toBe('2026-03-05')
  })

  it('складывает месяцы через границы года', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(addMonths('2025-12', 2)).toBe('2026-02')
    expect(addMonths('2026-03', -6)).toBe('2025-09')
  })

  it('называет месяцы и форматирует даты', () => {
    expect(monthLabel('2026-03')).toBe('Март 2026')
    expect(monthLabel('2026-03', true)).toBe('Мар')
    expect(formatDateLong('2026-03-05')).toBe('5 март 2026')
    expect(formatDateShort('2026-03-05')).toBe('05.03')
  })
})
