import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { FeedbackCard, FeedbackList } from './FeedbackList'
import * as apiModule from '@/services/api'
import type { FeedbackItem, PaginatedResponse, SentimentType } from '@/types'

describe('FeedbackList & FeedbackCard — Property & Unit Tests', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    vi.restoreAllMocks()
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
    vi.restoreAllMocks()
  })

  it('Property 7: El renderizado de feedbacks incluye texto original, badge, score y keywords (numRuns: 100)', () => {
    const sentimentArb = fc.constantFrom<SentimentType>(
      'positivo',
      'neutro',
      'negativo'
    )
    const feedbackArb: fc.Arbitrary<FeedbackItem> = fc.record({
      id: fc.uuid(),
      original_text: fc.string({ minLength: 1, maxLength: 60 }),
      sentiment: sentimentArb,
      score: fc.double({ min: -1, max: 1, noNaN: true }),
      keywords: fc.array(fc.string({ minLength: 3, maxLength: 12 }), {
        minLength: 1,
        maxLength: 4,
      }),
      analyzed_at: fc.constant('2026-10-01T00:00:00Z'),
    })

    fc.assert(
      fc.property(fc.array(feedbackArb, { minLength: 1, maxLength: 5 }), (items) => {
        act(() => {
          root?.render(
            <div>
              {items.map((item) => (
                <FeedbackCard key={item.id} feedback={item} />
              ))}
            </div>
          )
        })

        const cards = container!.querySelectorAll('[data-testid="feedback-item"]')
        if (cards.length !== items.length) return false

        return items.every((item, idx) => {
          const card = cards[idx]
          const textEl = card.querySelector('[data-testid="feedback-text"]')
          const badgeEl = card.querySelector('[data-testid="sentiment-badge"]')
          const scoreEl = card.querySelector('[data-testid="feedback-score"]')
          const kwEl = card.querySelector('[data-testid="feedback-keywords"]')

          const hasText = textEl?.textContent === item.original_text
          const hasBadge =
            badgeEl !== null && (badgeEl.textContent?.length ?? 0) > 0
          const hasScore =
            scoreEl?.textContent?.includes(item.score.toFixed(2)) ?? false
          const hasKeywords = item.keywords.every((kw) =>
            kwEl?.textContent?.includes(kw)
          )

          return hasText && hasBadge && hasScore && hasKeywords
        })
      }),
      { numRuns: 100 }
    )
  })

  it('filtra por sentimiento y solo muestra los feedbacks coincidentes', async () => {
    vi.spyOn(apiModule, 'getBatchFeedbacks').mockResolvedValueOnce({
      items: [
        {
          id: '1',
          original_text: 'Muy bueno',
          sentiment: 'positivo',
          score: 0.9,
          keywords: ['bueno'],
          analyzed_at: '2026-10-01T00:00:00Z',
        },
        {
          id: '2',
          original_text: 'Muy malo',
          sentiment: 'negativo',
          score: -0.85,
          keywords: ['malo'],
          analyzed_at: '2026-10-01T00:00:00Z',
        },
      ],
      total: 2,
      page: 1,
      page_size: 20,
      total_pages: 1,
    })

    await act(async () => {
      root?.render(
        <MemoryRouter>
          <FeedbackList
            batchId="batch-1"
            sentimentFilter="negativo"
            keywordFilter={null}
          />
        </MemoryRouter>
      )
    })

    const cards = container!.querySelectorAll('[data-testid="feedback-item"]')
    expect(cards.length).toBe(1)
    expect(cards[0].textContent).toContain('Muy malo')
    expect(cards[0].textContent).not.toContain('Muy bueno')
  })

  it('filtro por keyword y paginación: mantiene el filtro activo al cambiar de página', async () => {
    const sampleItem: FeedbackItem = {
      id: 'fb-1',
      original_text: 'El envío llegó tarde',
      sentiment: 'negativo',
      score: -0.6,
      keywords: ['envío'],
      analyzed_at: '2026-10-01T00:00:00Z',
    }

    const fetchSpy = vi
      .spyOn(apiModule, 'getBatchFeedbacks')
      .mockResolvedValueOnce({
        items: [sampleItem],
        total: 30,
        page: 1,
        page_size: 20,
        total_pages: 2,
      })
      .mockResolvedValueOnce({
        items: [{ ...sampleItem, id: 'fb-2', original_text: 'Página 2 envío' }],
        total: 30,
        page: 2,
        page_size: 20,
        total_pages: 2,
      })

    await act(async () => {
      root?.render(
        <MemoryRouter>
          <FeedbackList
            batchId="batch-1"
            sentimentFilter="negativo"
            keywordFilter="envío"
          />
        </MemoryRouter>
      )
    })

    expect(fetchSpy).toHaveBeenCalledWith('batch-1', 1, 20, 'negativo', 'envío')

    const nextBtn = container!.querySelector<HTMLButtonElement>(
      'button[aria-label="Página siguiente de comentarios"]'
    )!
    await act(async () => {
      nextBtn.click()
    })

    expect(fetchSpy).toHaveBeenCalledWith('batch-1', 2, 20, 'negativo', 'envío')
    expect(container!.textContent).toContain('Página 2 envío')
  })

  it('muestra skeleton durante la carga y EmptyState cuando no hay resultados', async () => {
    let resolveFetch!: (value: PaginatedResponse<FeedbackItem>) => void
    const pending = new Promise<PaginatedResponse<FeedbackItem>>((resolve) => {
      resolveFetch = resolve
    })
    vi.spyOn(apiModule, 'getBatchFeedbacks').mockReturnValueOnce(pending)

    act(() => {
      root?.render(
        <MemoryRouter>
          <FeedbackList batchId="batch-empty" sentimentFilter={null} keywordFilter={null} />
        </MemoryRouter>
      )
    })

    // Skeleton visible mientras carga
    expect(container!.querySelector('[data-testid="feedback-skeleton"]')).not.toBeNull()
    expect(container!.querySelector('[role="status"]')).not.toBeNull()

    await act(async () => {
      resolveFetch({
        items: [],
        total: 0,
        page: 1,
        page_size: 20,
        total_pages: 0,
      })
    })

    // EmptyState visible cuando no hay resultados
    expect(container!.querySelector('[data-testid="feedback-skeleton"]')).toBeNull()
    expect(container!.querySelector('[role="status"]')?.textContent).toContain(
      'No hay comentarios procesados'
    )
  })
})
