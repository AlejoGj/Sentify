import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { ChartOptions } from 'chart.js'
import {
  filterFeedbacksBySentiment,
  toggleKeywordFilter,
  toggleSentimentFilter,
} from '@/utils/filters'
import type { FeedbackItem, SentimentType } from '@/types'

// Mock ligero de react-chartjs-2 para renderizar canvas accesible en jsdom
let lastBarOptions: ChartOptions<'bar'> | undefined
let lastPieOptions: ChartOptions<'pie'> | undefined

vi.mock('react-chartjs-2', () => ({
  Bar: (props: { options?: ChartOptions<'bar'>; 'aria-label'?: string }) => {
    lastBarOptions = props.options
    return <canvas data-testid="bar-canvas" aria-label={props['aria-label']} />
  },
  Pie: (props: { options?: ChartOptions<'pie'>; 'aria-label'?: string }) => {
    lastPieOptions = props.options
    return <canvas data-testid="pie-canvas" aria-label={props['aria-label']} />
  },
}))

import { SentimentBarChart } from './SentimentBarChart'
import { SentimentPieChart } from './SentimentPieChart'

describe('Sentiment Charts & Filter Properties', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    lastBarOptions = undefined
    lastPieOptions = undefined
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

  it('Property 4: El filtro por sentimiento garantiza consistencia en la lista de feedbacks (numRuns: 100)', () => {
    const sentimentArb = fc.constantFrom<SentimentType>(
      'positivo',
      'neutro',
      'negativo'
    )
    const feedbackArb: fc.Arbitrary<FeedbackItem> = fc.record({
      id: fc.uuid(),
      original_text: fc.string({ minLength: 1, maxLength: 80 }),
      sentiment: sentimentArb,
      score: fc.double({ min: -1, max: 1, noNaN: true }),
      keywords: fc.array(fc.string({ minLength: 3, maxLength: 12 }), {
        maxLength: 5,
      }),
      analyzed_at: fc.constant('2026-10-01T00:00:00Z'),
    })

    fc.assert(
      fc.property(
        fc.array(feedbackArb, { maxLength: 30 }),
        sentimentArb,
        (feedbacks, filterSentiment) => {
          const filtered = filterFeedbacksBySentiment(feedbacks, filterSentiment)

          const allMatch = filtered.every(
            (item) => item.sentiment === filterSentiment
          )
          const noneExcludedIncorrectly =
            filtered.length ===
            feedbacks.filter((item) => item.sentiment === filterSentiment).length

          return allMatch && noneExcludedIncorrectly
        }
      ),
      { numRuns: 100 }
    )
  })

  it('Property 5: El toggle de filtro restaura el estado original (round-trip, numRuns: 100)', () => {
    const sentimentArb = fc.constantFrom<SentimentType>(
      'positivo',
      'neutro',
      'negativo'
    )

    // Round-trip para sentimentFilter
    fc.assert(
      fc.property(sentimentArb, (sentiment) => {
        const activated = toggleSentimentFilter(null, sentiment)
        const deactivated = toggleSentimentFilter(activated, sentiment)
        return activated === sentiment && deactivated === null
      }),
      { numRuns: 100 }
    )

    // Round-trip para keywordFilter
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 30 }), (keyword) => {
        const activated = toggleKeywordFilter(null, keyword)
        const deactivated = toggleKeywordFilter(activated, keyword)
        return activated === keyword && deactivated === null
      }),
      { numRuns: 100 }
    )
  })

  it('SentimentBarChart renderiza canvas con aria-label y dispara onSegmentClick al hacer clic', () => {
    const onSegmentClick = vi.fn()

    act(() => {
      root?.render(
        <SentimentBarChart
          distribution={{ positivo: 45, neutro: 30, negativo: 25 }}
          onSegmentClick={onSegmentClick}
        />
      )
    })

    const canvas = container!.querySelector('[data-testid="bar-canvas"]')
    expect(canvas).not.toBeNull()
    expect(canvas?.getAttribute('aria-label')).toContain(
      'Gráfico de barras de distribución de sentimientos'
    )

    // Simula clic en segmento 2 ('negativo')
    lastBarOptions?.onClick?.(
      {} as never,
      [{ datasetIndex: 0, index: 2, element: {} as never }],
      {} as never
    )
    expect(onSegmentClick).toHaveBeenCalledWith('negativo')
  })

  it('SentimentPieChart configura tooltip con conteo y porcentaje y dispara onSegmentClick', () => {
    const onSegmentClick = vi.fn()

    act(() => {
      root?.render(
        <SentimentPieChart
          distribution={{ positivo: 50, neutro: 25, negativo: 25 }}
          onSegmentClick={onSegmentClick}
        />
      )
    })

    const canvas = container!.querySelector('[data-testid="pie-canvas"]')
    expect(canvas).not.toBeNull()
    expect(canvas?.getAttribute('aria-label')).toContain('Gráfico circular')

    // Verifica formato del tooltip (conteo exacto + porcentaje)
    const labelCb = lastPieOptions?.plugins?.tooltip?.callbacks?.label
    expect(labelCb).toBeDefined()
    const formatted = labelCb?.call({} as never, {
      label: 'Positivo',
      parsed: 50,
    } as never)
    expect(formatted).toBe('Positivo: 50 (50.0%)')

    // Simula clic en segmento 0 ('positivo')
    lastPieOptions?.onClick?.(
      {} as never,
      [{ datasetIndex: 0, index: 0, element: {} as never }],
      {} as never
    )
    expect(onSegmentClick).toHaveBeenCalledWith('positivo')
  })
})
