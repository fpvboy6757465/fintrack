import type { Category, TxType } from './types'

export const CATEGORIES: Category[] = [
  { id: 'salary', name: 'Зарплата', type: 'income', group: 'income', color: '#8fd6ab' },
  { id: 'freelance', name: 'Фриланс', type: 'income', group: 'income', color: '#a6d9b8' },
  { id: 'investments', name: 'Инвестиции', type: 'income', group: 'income', color: '#bfe3cb' },
  { id: 'gifts', name: 'Подарки', type: 'income', group: 'income', color: '#d6eedd' },
  { id: 'other-income', name: 'Другое', type: 'income', group: 'income', color: '#e9f5ec' },

  { id: 'housing', name: 'Жильё', type: 'expense', group: 'need', color: '#8e96a3' },
  { id: 'groceries', name: 'Продукты', type: 'expense', group: 'need', color: '#a7aeb8' },
  { id: 'transport', name: 'Транспорт', type: 'expense', group: 'need', color: '#b9bfc7' },
  { id: 'health', name: 'Здоровье', type: 'expense', group: 'need', color: '#c9ced5' },
  { id: 'education', name: 'Образование', type: 'expense', group: 'need', color: '#d9dde2' },
  { id: 'utilities', name: 'Связь и ЖКХ', type: 'expense', group: 'need', color: '#ffc46b' },

  { id: 'cafe', name: 'Кафе', type: 'expense', group: 'want', color: '#ff7a45' },
  { id: 'entertainment', name: 'Развлечения', type: 'expense', group: 'want', color: '#ff9066' },
  { id: 'shopping', name: 'Покупки', type: 'expense', group: 'want', color: '#ffa982' },
  { id: 'travel', name: 'Путешествия', type: 'expense', group: 'want', color: '#ffbd9b' },
  { id: 'other-expense', name: 'Другое', type: 'expense', group: 'want', color: '#ffab8a' },
]

const CATEGORY_MAP = new Map(CATEGORIES.map((category) => [category.id, category]))

export const OTHER_CATEGORY: Category = {
  id: 'other-aggregate',
  name: 'Остальное',
  type: 'expense',
  group: 'want',
  color: '#6b7280',
}

export function getCategory(id: string): Category {
  return CATEGORY_MAP.get(id) ?? OTHER_CATEGORY
}

export function categoriesFor(type: TxType): Category[] {
  return CATEGORIES.filter((category) => category.type === type)
}
