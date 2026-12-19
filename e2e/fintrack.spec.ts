import { expect, test, type Page } from '@playwright/test'

async function addTransaction(
  page: Page,
  options: { type?: 'income' | 'expense'; amount: string; category: string; note?: string },
) {
  await page.getByRole('button', { name: 'Добавить операцию' }).click()
  const dialog = page.getByRole('dialog', { name: 'Добавить операцию' })
  await expect(dialog).toBeVisible()
  if (options.type === 'income') {
    await dialog.getByRole('button', { name: 'Доход' }).click()
  }
  await dialog.getByLabel('Сумма, ₽').fill(options.amount)
  await dialog.getByRole('radio', { name: new RegExp(options.category) }).click()
  if (options.note) {
    await dialog.getByLabel('Комментарий').fill(options.note)
  }
  await dialog.getByRole('button', { name: 'Сохранить операцию' }).click()
  await expect(dialog).toBeHidden()
}

test.describe('FinTrack', () => {
  test('открывает демо-дашборд с графиками и аналитикой', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/FinTrack/)
    await expect(page.getByRole('heading', { name: 'Финансы под контролем' })).toBeVisible()
    await expect(page.getByText('Журнал пуст. Баланс 0 ₽')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Итоги месяца' })).toContainText('0 ₽')
    await page.getByRole('button', { name: 'Показать демо' }).click()
    await expect(page.getByText(/Демо-режим/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Итоги месяца' })).toContainText('46,8%')
    await expect(page.getByRole('img', { name: /Динамика доходов и расходов/ })).toBeVisible()
    await expect(page.getByRole('img', { name: /Расходы по категориям/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Что говорят цифры' })).toBeVisible()

    await page.getByRole('button', { name: 'Аналитика', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Правило 50 / 30 / 20' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Сводка' })).toBeVisible()
    await expect(page.getByRole('row')).toHaveCount(7)
  })

  test('добавляет операции, валидирует форму и сохраняет данные после перезагрузки', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Показать демо' }).click()
    await page.getByRole('button', { name: 'Добавить операцию' }).click()
    const dialog = page.getByRole('dialog', { name: 'Добавить операцию' })
    await dialog.getByRole('button', { name: 'Сохранить операцию' }).click()
    await expect(dialog.getByText('Введите сумму больше нуля')).toBeVisible()
    await expect(dialog.getByText('Выберите категорию')).toBeVisible()

    await dialog.getByLabel('Сумма, ₽').fill('1500')
    await dialog.getByRole('radio', { name: /Кафе/ }).click()
    await dialog.getByLabel('Комментарий').fill('Обед в кофейне')
    await dialog.getByRole('button', { name: 'Сохранить операцию' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText(/Обед в кофейне/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Итоги месяца' })).toContainText(/99\s?950/)

    await addTransaction(page, {
      type: 'income',
      amount: '50000',
      category: 'Фриланс',
      note: 'Оплата проекта',
    })
    const stats = page.getByRole('region', { name: 'Итоги месяца' })
    await expect(stats).toContainText(/135\s?050/)
    await expect(stats).toContainText('57,5%')

    await page.reload()
    await expect(page.getByText(/Обед в кофейне/)).toBeVisible()
    await expect(page.getByText(/Оплата проекта/)).toBeVisible()
    await expect(stats).toContainText(/135\s?050/)

    const stored = await page.evaluate(() => localStorage.getItem('fintrack.state.v1'))
    expect(stored).toContain('Обед в кофейне')
  })

  test('начинает с нуля, ищет и удаляет операции в журнале', async ({ page }) => {
    page.on('dialog', (dialog) => dialog.accept())
    await page.goto('/')
    await expect(page.getByText(/Демо-режим/)).toBeHidden()
    await expect(page.getByText('Операций пока нет.')).toBeVisible()

    await addTransaction(page, {
      amount: '777',
      category: 'Покупки',
      note: 'Уникальная покупка',
    })
    await page.getByRole('button', { name: /^Операции/ }).click()
    await expect(page.getByRole('heading', { name: 'Все операции', level: 2 })).toBeVisible()
    await expect(page.getByText(/Уникальная покупка/)).toBeVisible()

    const search = page.getByLabel('Поиск по операциям')
    await search.fill('уникальная')
    await expect(page.getByText(/Уникальная покупка/)).toBeVisible()
    await search.fill('нет такой операции')
    await expect(page.getByText('Ничего не найдено.')).toBeVisible()
    await search.fill('')

    await page.getByRole('button', { name: /Удалить операцию Покупки/ }).click()
    await expect(page.getByText('Журнал пуст.', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByText(/Демо-режим/)).toBeHidden()
  })

  test('работает офлайн после первого визита: shell и данные доступны', async ({ page, context }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Финансы под контролем' })).toBeVisible()

    await page.waitForFunction(async () => {
      const registration = await navigator.serviceWorker.ready
      if (!registration.active) return false
      const keys = await caches.keys()
      const cache = await caches.open(keys[0] ?? 'fintrack-shell-v1')
      const requests = await cache.keys()
      return requests.some((request) => /\/assets\/index-.*\.js$/.test(request.url))
    })

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Финансы под контролем' })).toBeVisible()
    await expect
      .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
      .toBe(true)

    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Финансы под контролем' })).toBeVisible()
    // Playwright setOffline не меняет navigator.onLine, поэтому проверяем реакцию UI на событие offline.
    await page.evaluate(() => window.dispatchEvent(new Event('offline')))
    await expect(page.getByRole('status')).toContainText('Офлайн')

    await addTransaction(page, {
      amount: '420',
      category: 'Кафе',
      note: 'Офлайн-кофе',
    })
    await expect(page.getByText(/Офлайн-кофе/)).toBeVisible()
    await page.reload()
    await expect(page.getByText(/Офлайн-кофе/)).toBeVisible()
    await context.setOffline(false)
  })
})
