import type { Category, TxType } from './types'

export const CATEGORIES: Category[] = [
  { id: 'salary', name: 'Зарплата', type: 'income', group: 'income', color: '#1f7a5a', icon: '💼' },
  { id: 'freelance', name: 'Фриланс', type: 'income', group: 'income', color: '#3b8f6b', icon: '🧑‍💻' },
  { id: 'investments', name: 'Инвестиции', type: 'income', group: 'income', color: '#5aa57d', icon: '📈' },
  { id: 'gifts', name: 'Подарки', type: 'income', group: 'income', color: '#86bf9d', icon: '🎁' },
  { id: 'other-income', name: 'Другое', type: 'income', group: 'income', color: '#a9d2b9', icon: '✨' },

  { id: 'housing', name: 'Жильё', type: 'expense', group: 'need', color: '#2f6f5e', icon: '🏠' },
  { id: 'groceries', name: 'Продукты', type: 'expense', group: 'need', color: '#6fa14a', icon: '🥑' },
  { id: 'transport', name: 'Транспорт', type: 'expense', group: 'need', color: '#3b82a6', icon: '🚇' },
  { id: 'health', name: 'Здоровье', type: 'expense', group: 'need', color: '#e07a5f', icon: '💊' },
  { id: 'education', name: 'Образование', type: 'expense', group: 'need', color: '#8a7fd1', icon: '📚' },
  { id: 'utilities', name: 'Связь и ЖКХ', type: 'expense', group: 'need', color: '#d9a441', icon: '📱' },

  { id: 'cafe', name: 'Кафе', type: 'expense', group: 'want', color: '#f08a5d', icon: '☕' },
  { id: 'entertainment', name: 'Развлечения', type: 'expense', group: 'want', color: '#d65a7a', icon: '🎬' },
  { id: 'shopping', name: 'Покупки', type: 'expense', group: 'want', color: '#c084fc', icon: '🛍️' },
  { id: 'travel', name: 'Путешествия', type: 'expense', group: 'want', color: '#2dd4bf', icon: '✈️' },
  { id: 'other-expense', name: 'Другое', type: 'expense', group: 'want', color: '#9ca3af', icon: '🧩' },
]

const CATEGORY_MAP = new Map(CATEGORIES.map((category) => [category.id, category]))

export const OTHER_CATEGORY: Category = {
  id: 'other-aggregate',
  name: 'Остальное',
  type: 'expense',
  group: 'want',
  color: '#b8b2a6',
  icon: '•',
}

export function getCategory(id: string): Category {
  return CATEGORY_MAP.get(id) ?? OTHER_CATEGORY
}

export function categoriesFor(type: TxType): Category[] {
  return CATEGORIES.filter((category) => category.type === type)
}
