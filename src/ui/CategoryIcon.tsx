import type { CSSProperties } from 'react'
import type { Category } from '../domain/types'

interface Props {
  category: Category
  size?: 'sm' | 'md' | 'lg'
}

export function CategoryIcon({ category, size = 'md' }: Props) {
  return (
    <span
      className={`cat-icon cat-icon--${size}`}
      style={{ '--cat-color': category.color } as CSSProperties}
      aria-hidden="true"
    >
      <span>{category.icon}</span>
    </span>
  )
}
