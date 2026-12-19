import type { Insight } from '../domain/types'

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
      </header>
      <ul className="insights__list">
        {insights.map((insight) => (
          <li key={insight.id} className={`insight insight--${insight.tone}`}>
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
