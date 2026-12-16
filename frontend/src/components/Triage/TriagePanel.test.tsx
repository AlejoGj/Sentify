import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { TriagePanel } from './TriagePanel'
import * as apiModule from '@/services/api'

describe('TriagePanel (Unit Tests)', () => {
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

  it('muestra solo feedbacks con score menor a -0.7 ordenados por criticidad con texto, score y keywords', async () => {
    const triageSpy = vi.spyOn(apiModule, 'getBatchTriage').mockResolvedValueOnce({
      items: [
        {
          id: 'u-1',
          original_text: 'Pésima atención, jamás volveré',
          sentiment: 'negativo',
          score: -0.95,
          keywords: ['atención', 'pésima'],
          analyzed_at: '2026-10-01T00:00:00Z',
        },
        {
          id: 'u-2',
          original_text: 'El producto llegó roto y nadie responde',
          sentiment: 'negativo',
          score: -0.78,
          keywords: ['producto', 'roto'],
          analyzed_at: '2026-10-01T00:01:00Z',
        },
        {
          id: 'non-urgent',
          original_text: 'Podría mejorar un poco',
          sentiment: 'negativo',
          score: -0.35,
          keywords: ['mejorar'],
          analyzed_at: '2026-10-01T00:02:00Z',
        },
      ],
      total: 2,
      page: 1,
      page_size: 10,
      total_pages: 1,
    })

    await act(async () => {
      root?.render(<TriagePanel batchId="batch-1" />)
    })

    expect(triageSpy).toHaveBeenCalledWith('batch-1', 1, 10)

    const items = container!.querySelectorAll('[data-testid="triage-item"]')
    expect(items.length).toBe(2)

    expect(items[0].textContent).toContain('Pésima atención, jamás volveré')
    expect(items[0].textContent).toContain('-0.95')
    expect(items[0].textContent).toContain('atención')

    expect(items[1].textContent).toContain('El producto llegó roto')
    expect(items[1].textContent).toContain('-0.78')
    expect(items[1].textContent).toContain('roto')

    expect(container!.textContent).not.toContain('Podría mejorar un poco')
  })

  it('muestra EmptyState con "No se detectaron comentarios urgentes" cuando no hay urgentes', async () => {
    vi.spyOn(apiModule, 'getBatchTriage').mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      page_size: 10,
      total_pages: 0,
    })

    await act(async () => {
      root?.render(<TriagePanel batchId="batch-calm" />)
    })

    const status = container!.querySelector('[role="status"]')
    expect(status).not.toBeNull()
    expect(status?.textContent).toBe('No se detectaron comentarios urgentes')
  })
})
