import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { SummaryCards } from './SummaryCards'
import type { BatchSummary } from '@/types'

describe('SummaryCards (Unit Tests)', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    if (root) {
      act(() => {
        root?.unmount()
      })
    }
    if (container && container.parentNode) {
      container.parentNode.removeChild(container)
    }
    container = null
    root = null
  })

  it('muestra todos los campos de BatchSummary con etiquetas aria-label descriptivas', () => {
    const summary: BatchSummary = {
      batch_id: 'batch-1',
      total_feedbacks: 200,
      sentiment_distribution: { positivo: 110, neutro: 50, negativo: 40 },
      sentiment_percentages: { positivo: 55.0, neutro: 25.0, negativo: 20.0 },
      urgent_count: 7,
    }

    act(() => {
      root?.render(
        <MemoryRouter>
          <SummaryCards summary={summary} />
        </MemoryRouter>
      )
    })

    const articles = container!.querySelectorAll('article')
    expect(articles.length).toBe(5)

    expect(container!.textContent).toContain('200')
    expect(container!.textContent).toContain('55.0%')
    expect(container!.textContent).toContain('25.0%')
    expect(container!.textContent).toContain('20.0%')
    expect(container!.textContent).toContain('7')

    expect(
      container!.querySelector('article[aria-label="Total de comentarios: 200"]')
    ).not.toBeNull()
    expect(
      container!.querySelector(
        'article[aria-label="Cantidad de comentarios urgentes: 7"]'
      )
    ).not.toBeNull()
  })

  it('renderiza EmptyState con CTA cuando total_feedbacks es 0', () => {
    const emptySummary: BatchSummary = {
      batch_id: 'batch-empty',
      total_feedbacks: 0,
      sentiment_distribution: { positivo: 0, neutro: 0, negativo: 0 },
      sentiment_percentages: { positivo: 0, neutro: 0, negativo: 0 },
      urgent_count: 0,
    }

    act(() => {
      root?.render(
        <MemoryRouter>
          <SummaryCards summary={emptySummary} />
        </MemoryRouter>
      )
    })

    expect(container!.querySelector('[role="status"]')?.textContent).toContain(
      'No hay resultados disponibles'
    )
    expect(container!.querySelector('a[href="/upload"]')).not.toBeNull()
  })
})
