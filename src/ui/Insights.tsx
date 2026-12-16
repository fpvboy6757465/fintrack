import type { Insight } from '../domain/types'
import { IconSparkles } from './icons'

interface Props {
  insights: Insight[]
}

export function Insights({ insights }: Props) {
  return (
    <section className="panel insights" aria-labelledby="insights-title">
      <header className="panel__head">
        <div>
          <span className="eyebrow">Автоматический разбор</span>
          <h2 id="insights-title">Что говорят цифры</h2>
        </div>
        <span className="panel__badge">
          <IconSparkles width={16} height={16} /> инсайты
        </span>
      </header>
      <ul className="insights__list">
        {insights.map((insight) => (
          <li key={insight.id} className={`insight insight--${insight.tone}`}>
            <span className="insight__dot" aria-hidden="true" />
            <div>
              <strong>{insight.title}</strong>
              <p>{insight.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
