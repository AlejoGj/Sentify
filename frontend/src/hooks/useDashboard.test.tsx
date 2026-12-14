import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useDashboard, type UseDashboardResult } from './useDashboard'
import * as apiModule from '@/services/api'

describe('useDashboard Hook', () => {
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

  it('no realiza llamadas si batchId es null', async () => {
    const summarySpy = vi.spyOn(apiModule, 'getBatchSummary')
    const keywordsSpy = vi.spyOn(apiModule, 'getBatchKeywords')
    const feedbacksSpy = vi.spyOn(apiModule, 'getBatchFeedbacks')

    let hookResult: UseDashboardResult | undefined

    function Consumer() {
      hookResult = useDashboard(null)
      return null
    }

    await act(async () => {
      root?.render(<Consumer />)
    })

    expect(summarySpy).not.toHaveBeenCalled()
    expect(keywordsSpy).not.toHaveBeenCalled()
    expect(feedbacksSpy).not.toHaveBeenCalled()
    expect(hookResult?.summary).toBeNull()
    expect(hookResult?.keywords).toEqual([])
    expect(hookResult?.feedbacks).toBeNull()
  })

  it('carga summary, keywords y feedbacks en paralelo y recarga feedbacks al cambiar filtros', async () => {
    const mockSummary = {
      batch_id: 'batch-1',
      total_feedbacks: 2,
      sentiment_distribution: { positivo: 1, neutro: 0, negativo: 1 },
      sentiment_percentages: { positivo: 50, neutro: 0, negativo: 50 },
      urgent_count: 1,
    }
    const mockKeywords = [{ word: 'soporte', frequency: 5 }]
    const mockFeedbacksAll = {
      items: [
        {
          id: 'f1',
          original_text: 'Excelente soporte',
          sentiment: 'positivo' as const,
          score: 0.9,
          keywords: ['soporte'],
          analyzed_at: '2026-10-01T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      page_size: 20,
      total_pages: 1,
    }

    const summarySpy = vi
      .spyOn(apiModule, 'getBatchSummary')
      .mockResolvedValueOnce(mockSummary)
    const keywordsSpy = vi
      .spyOn(apiModule, 'getBatchKeywords')
      .mockResolvedValueOnce(mockKeywords)
    const feedbacksSpy = vi
      .spyOn(apiModule, 'getBatchFeedbacks')
      .mockResolvedValue(mockFeedbacksAll)

    let hookResult: UseDashboardResult | undefined

    function Consumer() {
      hookResult = useDashboard('batch-1')
      return null
    }

    await act(async () => {
      root?.render(<Consumer />)
    })

    expect(summarySpy).toHaveBeenCalledWith('batch-1')
    expect(keywordsSpy).toHaveBeenCalledWith('batch-1')
    expect(feedbacksSpy).toHaveBeenCalledWith('batch-1', 1, 20, null, null)
    expect(hookResult?.summary).toEqual(mockSummary)
    expect(hookResult?.keywords).toEqual(mockKeywords)
    expect(hookResult?.feedbacks).toEqual(mockFeedbacksAll)

    // Al cambiar sentimentFilter, re-ejecuta getBatchFeedbacks con el nuevo filtro
    await act(async () => {
      hookResult?.setFilters((prev) => ({
        ...prev,
        sentimentFilter: 'negativo',
      }))
    })

    expect(feedbacksSpy).toHaveBeenCalledWith('batch-1', 1, 20, 'negativo', null)

    // Al cambiar keywordFilter, re-ejecuta getBatchFeedbacks con keyword
    await act(async () => {
      hookResult?.setFilters((prev) => ({
        ...prev,
        keywordFilter: 'soporte',
      }))
    })

    expect(feedbacksSpy).toHaveBeenCalledWith('batch-1', 1, 20, 'negativo', 'soporte')
  })
})
