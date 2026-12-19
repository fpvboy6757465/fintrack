import type { CSSProperties } from 'react'
import type { Category } from '../domain/types'

interface Props {
  category: Category
  size?: 'sm' | 'md' | 'lg'
}

const GLYPHS: Record<string, string> = {
  salary: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  freelance: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 19h20"/>',
  investments: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  gifts:
    '<rect x="3" y="8" width="18" height="4"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2-4-6-4-6-1s3 1 6 1zM12 8c2-4 6-4 6-1s-3 1-6 1z"/>',
  'other-income': '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  housing: '<path d="M3 11l9-7 9 7M6 10v10h12V10"/>',
  groceries: '<path d="M5 9h14l-2 11H7L5 9zM9 9l2-5M15 9l-2-5"/>',
  transport:
    '<rect x="5" y="3" width="14" height="15" rx="2"/><path d="M5 11h14M8 18v3M16 18v3"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/>',
  health: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  education: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13"/>',
  utilities: '<path d="M8 3v5M16 3v5M6 8h12v3a6 6 0 0 1-12 0V8zM12 17v4"/>',
  cafe: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM17 10h2a2 2 0 0 1 0 4h-2M7 3v3M11 3v3"/>',
  entertainment: '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4V8z"/>',
  shopping: '<path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2"/>',
  travel: '<circle cx="12" cy="12" r="9"/><path d="M16 8l-2 6-6 2 2-6 6-2z"/>',
  other: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
}

export function CategoryIcon({ category, size = 'md' }: Props) {
  const glyph = GLYPHS[category.id] ?? GLYPHS.other
  return (
    <span
      className={`cat-icon cat-icon--${size}`}
      style={{ '--cat-color': category.color } as CSSProperties}
      aria-hidden="true"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: glyph }}
      />
    </span>
  )
}
