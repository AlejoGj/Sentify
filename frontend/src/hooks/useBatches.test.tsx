import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useBatches, type UseBatchesResult } from './useBatches'
import * as apiModule from '@/services/api'

describe('useBatches Hook', () => {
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

  it('carga la página inicial y recarga automáticamente al cambiar de página', async () => {
    const page1Data = {
      items: [
        {
          id: 'b-1',
          filename: 'lote1.csv',
          status: 'completed' as const,
          total_rows: 10,
          processed_rows: 10,
          error_rows: 0,
          uploaded_at: '2026-10-01T10:00:00Z',
          completed_at: '2026-10-01T10:01:00Z',
          urgent_count: 1,
        },
      ],
      total: 15,
      page: 1,
      page_size: 10,
      total_pages: 2,
    }

    const page2Data = {
      ...page1Data,
      items: [{ ...page1Data.items[0], id: 'b-2', filename: 'lote2.csv' }],
      page: 2,
    }

    const getBatchesSpy = vi
      .spyOn(apiModule, 'getBatches')
      .mockResolvedValueOnce(page1Data)
      .mockResolvedValueOnce(page2Data)

    let hookResult: UseBatchesResult | undefined

    function Consumer() {
      hookResult = useBatches(1, 10)
      return null
    }

    await act(async () => {
      root?.render(<Consumer />)
    })

    expect(getBatchesSpy).toHaveBeenCalledWith(1, 10)
    expect(hookResult?.data?.items[0].filename).toBe('lote1.csv')
    expect(hookResult?.loading).toBe(false)
    expect(hookResult?.error).toBeNull()

    await act(async () => {
      hookResult?.setPage(2)
    })

    expect(getBatchesSpy).toHaveBeenCalledWith(2, 10)
    expect(hookResult?.page).toBe(2)
    expect(hookResult?.data?.items[0].filename).toBe('lote2.csv')
  })

  it('captura errores de carga y expone mensaje de error', async () => {
    vi.spyOn(apiModule, 'getBatches').mockRejectedValueOnce(new Error('500'))

    let hookResult: UseBatchesResult | undefined

    function Consumer() {
      hookResult = useBatches()
      return null
    }

    await act(async () => {
      root?.render(<Consumer />)
    })

    expect(hookResult?.loading).toBe(false)
    expect(hookResult?.error).toContain('No se pudo cargar el historial de lotes')
  })
})
