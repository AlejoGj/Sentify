import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { BatchHistory, BatchRow } from './BatchHistory'
import * as apiModule from '@/services/api'
import type { BatchListItem } from '@/types'

describe('BatchHistory & BatchRow — Property & Unit Tests', () => {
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

  it('Property 8: El Badge_Urgencia es visible si y solo si urgent_count > 0 (numRuns: 100)', () => {
    const batchArb: fc.Arbitrary<BatchListItem> = fc.record({
      id: fc.uuid(),
      filename: fc.string({ minLength: 1, maxLength: 20 }).map((s) => `${s}.csv`),
      status: fc.constantFrom('pending', 'processing', 'completed', 'error'),
      total_rows: fc.nat({ max: 1000 }),
      processed_rows: fc.nat({ max: 1000 }),
      error_rows: fc.nat({ max: 100 }),
      uploaded_at: fc.constant('2026-10-01T12:00:00Z'),
      completed_at: fc.constant('2026-10-01T12:05:00Z'),
      urgent_count: fc.nat({ max: 50 }),
    })

    fc.assert(
      fc.property(batchArb, (batch) => {
        act(() => {
          root?.render(
            <table>
              <tbody>
                <BatchRow batch={batch} onSelect={() => {}} />
              </tbody>
            </table>
          )
        })

        const badge = container!.querySelector('[data-testid="urgency-badge"]')
        if (batch.urgent_count > 0) {
          return badge !== null && badge.getAttribute('role') === 'status'
        }
        return badge === null
      }),
      { numRuns: 100 }
    )
  })

  it('renderiza todos los campos requeridos, muestra/oculta badge y dispara onSelect al hacer clic', async () => {
    const onSelect = vi.fn()
    vi.spyOn(apiModule, 'getBatches').mockResolvedValueOnce({
      items: [
        {
          id: 'batch-urgent',
          filename: 'criticos.csv',
          status: 'completed',
          total_rows: 100,
          processed_rows: 98,
          error_rows: 2,
          uploaded_at: '2026-10-01T15:00:00Z',
          completed_at: '2026-10-01T15:01:00Z',
          urgent_count: 5,
        },
        {
          id: 'batch-calm',
          filename: 'normales.csv',
          status: 'processing',
          total_rows: 40,
          processed_rows: 20,
          error_rows: 0,
          uploaded_at: '2026-10-02T15:00:00Z',
          completed_at: null,
          urgent_count: 0,
        },
      ],
      total: 2,
      page: 1,
      page_size: 10,
      total_pages: 1,
    })

    await act(async () => {
      root?.render(
        <MemoryRouter>
          <BatchHistory onSelect={onSelect} />
        </MemoryRouter>
      )
    })

    const rows = container!.querySelectorAll('tbody tr')
    expect(rows.length).toBe(2)

    // Primera fila: todos los campos + badge presente
    expect(rows[0].textContent).toContain('criticos.csv')
    expect(rows[0].textContent).toContain('Completado')
    expect(rows[0].textContent).toContain('100')
    expect(rows[0].textContent).toContain('98')
    expect(rows[0].textContent).toContain('2')
    expect(rows[0].querySelector('[data-testid="urgency-badge"]')).not.toBeNull()

    // Segunda fila: sin badge
    expect(rows[1].textContent).toContain('normales.csv')
    expect(rows[1].textContent).toContain('En progreso')
    expect(rows[1].querySelector('[data-testid="urgency-badge"]')).toBeNull()

    // Click en primera fila
    act(() => {
      rows[0].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(onSelect).toHaveBeenCalledWith('batch-urgent')
  })

  it('muestra EmptyState con CTA a /upload cuando la lista está vacía', async () => {
    vi.spyOn(apiModule, 'getBatches').mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      page_size: 10,
      total_pages: 0,
    })

    await act(async () => {
      root?.render(
        <MemoryRouter>
          <BatchHistory onSelect={() => {}} />
        </MemoryRouter>
      )
    })

    expect(container!.querySelector('[role="status"]')).not.toBeNull()
    expect(container!.querySelector('a[href="/upload"]')).not.toBeNull()
  })

  it('paginación: Siguiente incrementa la página y Anterior la decrementa', async () => {
    const sampleBatch: BatchListItem = {
      id: 'b-1',
      filename: 'pagina1.csv',
      status: 'completed',
      total_rows: 10,
      processed_rows: 10,
      error_rows: 0,
      uploaded_at: '2026-10-01T10:00:00Z',
      completed_at: '2026-10-01T10:01:00Z',
      urgent_count: 0,
    }

    const getBatchesSpy = vi
      .spyOn(apiModule, 'getBatches')
      .mockResolvedValueOnce({
        items: [sampleBatch],
        total: 20,
        page: 1,
        page_size: 10,
        total_pages: 2,
      })
      .mockResolvedValueOnce({
        items: [{ ...sampleBatch, id: 'b-2', filename: 'pagina2.csv' }],
        total: 20,
        page: 2,
        page_size: 10,
        total_pages: 2,
      })
      .mockResolvedValueOnce({
        items: [sampleBatch],
        total: 20,
        page: 1,
        page_size: 10,
        total_pages: 2,
      })

    await act(async () => {
      root?.render(
        <MemoryRouter>
          <BatchHistory onSelect={() => {}} />
        </MemoryRouter>
      )
    })

    expect(container!.textContent).toContain('Página 1 de 2')
    const nextBtn = container!.querySelector<HTMLButtonElement>(
      'button[aria-label="Página siguiente"]'
    )!
    const prevBtn = container!.querySelector<HTMLButtonElement>(
      'button[aria-label="Página anterior"]'
    )!
    expect(prevBtn.disabled).toBe(true)
    expect(nextBtn.disabled).toBe(false)

    await act(async () => {
      nextBtn.click()
    })

    expect(getBatchesSpy).toHaveBeenCalledWith(2, 10)
    expect(container!.textContent).toContain('Página 2 de 2')
    expect(container!.textContent).toContain('pagina2.csv')

    const prevBtnPage2 = container!.querySelector<HTMLButtonElement>(
      'button[aria-label="Página anterior"]'
    )!
    await act(async () => {
      prevBtnPage2.click()
    })

    expect(getBatchesSpy).toHaveBeenCalledWith(1, 10)
    expect(container!.textContent).toContain('Página 1 de 2')
  })
})
