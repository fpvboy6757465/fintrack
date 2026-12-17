import type { Category, TxType } from './types'

export const CATEGORIES: Category[] = [
  { id: 'salary', name: 'Зарплата', type: 'income', group: 'income', color: '#8fd6ab', icon: '💼' },
  { id: 'freelance', name: 'Фриланс', type: 'income', group: 'income', color: '#a6d9b8', icon: '🧑‍💻' },
  { id: 'investments', name: 'Инвестиции', type: 'income', group: 'income', color: '#bfe3cb', icon: '📈' },
  { id: 'gifts', name: 'Подарки', type: 'income', group: 'income', color: '#d6eedd', icon: '🎁' },
  { id: 'other-income', name: 'Другое', type: 'income', group: 'income', color: '#e9f5ec', icon: '✨' },

  { id: 'housing', name: 'Жильё', type: 'expense', group: 'need', color: '#8e96a3', icon: '🏠' },
  { id: 'groceries', name: 'Продукты', type: 'expense', group: 'need', color: '#a7aeb8', icon: '🥑' },
  { id: 'transport', name: 'Транспорт', type: 'expense', group: 'need', color: '#b9bfc7', icon: '🚇' },
  { id: 'health', name: 'Здоровье', type: 'expense', group: 'need', color: '#c9ced5', icon: '💊' },
  { id: 'education', name: 'Образование', type: 'expense', group: 'need', color: '#d9dde2', icon: '📚' },
  { id: 'utilities', name: 'Связь и ЖКХ', type: 'expense', group: 'need', color: '#ffc46b', icon: '📱' },

  { id: 'cafe', name: 'Кафе', type: 'expense', group: 'want', color: '#ff7a45', icon: '☕' },
  { id: 'entertainment', name: 'Развлечения', type: 'expense', group: 'want', color: '#ff9066', icon: '🎬' },
  { id: 'shopping', name: 'Покупки', type: 'expense', group: 'want', color: '#ffa982', icon: '🛍️' },
  { id: 'travel', name: 'Путешествия', type: 'expense', group: 'want', color: '#ffbd9b', icon: '✈️' },
  { id: 'other-expense', name: 'Другое', type: 'expense', group: 'want', color: '#ffab8a', icon: '🧩' },
]

const CATEGORY_MAP = new Map(CATEGORIES.map((category) => [category.id, category]))

export const OTHER_CATEGORY: Category = {
  id: 'other-aggregate',
  name: 'Остальное',
  type: 'expense',
  group: 'want',
  color: '#6b7280',
  icon: '•',
}

export function getCategory(id: string): Category {
  return CATEGORY_MAP.get(id) ?? OTHER_CATEGORY
}

export function categoriesFor(type: TxType): Category[] {
  return CATEGORIES.filter((category) => category.type === type)
}
