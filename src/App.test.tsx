import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './data/financeRepository'
import type { FinanceState } from './domain/types'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 16, 12, 0, 0))
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

function stored(): FinanceState {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as FinanceState
}

describe('FinTrack App', () => {
  it('стартует с нуля, а демо-дашборд открывает по кнопке', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByText('Финансы под контролем')).toBeInTheDocument()
    expect(screen.queryByText(/Демо-режим/)).not.toBeInTheDocument()
    expect(screen.getByText('Журнал пуст. Баланс 0 ₽')).toBeInTheDocument()
    expect(screen.getByText('Операций пока нет.')).toBeInTheDocument()
    expect(
      within(screen.getByRole('group', { name: 'Выбор месяца' })).getByText('Декабрь 2026'),
    ).toBeInTheDocument()
    let stats = screen.getByRole('region', { name: 'Итоги месяца' })
    expect(within(stats).getAllByText(/0\s?₽/).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Показать демо' }))
    expect(screen.getByText(/Демо-режим/)).toBeInTheDocument()
    stats = screen.getByRole('region', { name: 'Итоги месяца' })
    expect(within(stats).getByText(/86[\s\u00A0\u202F]550/)).toBeInTheDocument()
    expect(within(stats).getByText(/185[\s\u00A0\u202F]000/)).toBeInTheDocument()
    expect(within(stats).getByText('46,8%')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Динамика доходов и расходов/ })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Расходы по категориям/ })).toBeInTheDocument()
    expect(screen.getByText('Что говорят цифры')).toBeInTheDocument()
    expect(screen.getByText('Крупнейшая категория')).toBeInTheDocument()
  })

  it('добавляет расход и доход через форму с валидацией и сохраняет в localStorage', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Показать демо' }))

    await user.click(screen.getByRole('button', { name: 'Добавить операцию' }))
    const dialog = screen.getByRole('dialog', { name: 'Добавить операцию' })
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить операцию' }))

    expect(within(dialog).getByText('Введите сумму больше нуля')).toBeInTheDocument()
    expect(within(dialog).getByText('Выберите категорию')).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Сумма, ₽'), '1500')
    await user.click(within(dialog).getByRole('radio', { name: /Кафе/ }))
    await user.type(within(dialog).getByLabelText('Комментарий'), 'Тест-обед')
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить операцию' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/Тест-обед/)).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Итоги месяца' })).getByText(/99[\s\u00A0\u202F]950/),
    ).toBeInTheDocument()

    await waitFor(() => {
      const state = stored()
      const added = state.transactions.find((item) => item.note === 'Тест-обед')
      expect(added).toMatchObject({
        type: 'expense',
        amount: 1500,
        categoryId: 'cafe',
        date: '2026-12-16',
      })
    })

    await user.click(screen.getByRole('button', { name: 'Добавить операцию' }))
    const incomeDialog = screen.getByRole('dialog', { name: 'Добавить операцию' })
    await user.click(within(incomeDialog).getByRole('button', { name: 'Доход' }))
    await user.type(within(incomeDialog).getByLabelText('Сумма, ₽'), '50000')
    await user.click(within(incomeDialog).getByRole('radio', { name: /Фриланс/ }))
    await user.type(within(incomeDialog).getByLabelText('Комментарий'), 'Проект')
    await user.click(within(incomeDialog).getByRole('button', { name: 'Сохранить операцию' }))

    await waitFor(() => {
      const state = stored()
      expect(state.transactions.some((item) => item.note === 'Проект' && item.type === 'income')).toBe(true)
    })
    const incomeStats = screen.getByRole('region', { name: 'Итоги месяца' })
    expect(within(incomeStats).getByText(/135[\s\u00A0\u202F]050/)).toBeInTheDocument()
    expect(within(incomeStats).getByText('57,5%')).toBeInTheDocument()
  })

  it('закрывает форму по Escape и не сохраняет отменённую операцию', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Добавить операцию' }))
    await user.type(screen.getByLabelText('Сумма, ₽'), '999')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(stored().transactions.some((item) => item.amount === 999)).toBe(false)
  })

  it('сбрасывает демо только после подтверждения и начинает с чистого листа', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Показать демо' }))

    await user.click(screen.getByRole('button', { name: 'Начать с нуля' }))
    expect(confirmSpy).toHaveBeenCalledTimes(1)
    expect(screen.getByText(/Демо-режим/)).toBeInTheDocument()

    confirmSpy.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Начать с нуля' }))
    await waitFor(() => {
      expect(screen.queryByText(/Демо-режим/)).not.toBeInTheDocument()
    })
    expect(screen.getByText('Операций пока нет.')).toBeInTheDocument()
    expect(stored()).toEqual({ version: 1, isDemo: false, transactions: [] })
  })

  it('показывает все операции, ищет по комментарию и удаляет запись', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Добавить операцию' }))
    const dialog = screen.getByRole('dialog', { name: 'Добавить операцию' })
    await user.type(within(dialog).getByLabelText('Сумма, ₽'), '777')
    await user.click(within(dialog).getByRole('radio', { name: /Покупки/ }))
    await user.type(within(dialog).getByLabelText('Комментарий'), 'Уникальная покупка')
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить операцию' }))

    await user.click(screen.getByRole('button', { name: /^Операции/ }))
    expect(screen.getByRole('heading', { name: 'Все операции', level: 2 })).toBeInTheDocument()
    expect(screen.getByText(/Уникальная покупка/)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Поиск по операциям'), 'уникальная')
    expect(screen.getByText(/Уникальная покупка/)).toBeInTheDocument()
    await user.clear(screen.getByLabelText('Поиск по операциям'))
    await user.type(screen.getByLabelText('Поиск по операциям'), 'несуществующее')
    expect(screen.getByText('Ничего не найдено.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Поиск по операциям'))
    await user.click(screen.getByRole('button', { name: /Удалить операцию Покупки/ }))
    expect(screen.getByText('Журнал пуст.', { selector: 'p' })).toBeInTheDocument()
    await waitFor(() => {
      expect(stored().transactions).toHaveLength(0)
    })
  })

  it('переключает месяцы и показывает аналитику с таблицей и правилом 50/30/20', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Аналитика/ }))
    expect(screen.getByRole('heading', { name: 'Аналитика месяца' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Правило 50 / 30 / 20' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Куда уходят деньги' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Сводка' })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(7)
    expect(screen.getByRole('progressbar', { name: /Обязательные/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Предыдущий месяц' }))
    expect(
      within(screen.getByRole('group', { name: 'Выбор месяца' })).getByText('Ноябрь 2026'),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Аналитика месяца' })).toBeInTheDocument()
  })

  it('сохраняет операции между перезапусками приложения', async () => {
    const user = userEvent.setup()
    const first = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Добавить операцию' }))
    const dialog = screen.getByRole('dialog', { name: 'Добавить операцию' })
    await user.type(within(dialog).getByLabelText('Сумма, ₽'), '2500')
    await user.click(within(dialog).getByRole('radio', { name: /Продукты/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить операцию' }))
    await waitFor(() => expect(stored().transactions).toHaveLength(1))

    first.unmount()
    render(<App />)
    expect(screen.queryByText(/Демо-режим/)).not.toBeInTheDocument()
    const statsAfterReload = screen.getByRole('region', { name: 'Итоги месяца' })
    expect(within(statsAfterReload).getAllByText(/2[\s\u00A0\u202F]500/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Продукты/).length).toBeGreaterThan(0)
  })
})
