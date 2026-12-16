import type { ReactNode } from 'react'

interface Props {
  label: string
  value: string
  hint: string
  tone: 'balance' | 'income' | 'expense' | 'savings'
  icon: ReactNode
  featured?: boolean
}

export function StatCard({ label, value, hint, tone, icon, featured = false }: Props) {
  return (
    <article className={`stat-card stat-card--${tone}${featured ? ' stat-card--featured' : ''}`}>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        <span className="stat-card__icon">{icon}</span>
      </div>
      <strong className="stat-card__value">{value}</strong>
      <span className="stat-card__hint">{hint}</span>
    </article>
  )
}
