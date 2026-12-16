import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { KeywordCloud, computeKeywordFontSize } from './KeywordCloud'
import { api, getBatchFeedbacks } from '@/services/api'

describe('KeywordCloud & Keyword Filter Property', () => {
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

  it('Property 6: El filtro por keyword adjunta el parámetro correcto al endpoint (numRuns: 100)', async () => {
    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
      data: { items: [], total: 0, page: 1, page_size: 20, total_pages: 0 },
    })

    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0),
        async (keyword) => {
          getSpy.mockClear()
          await getBatchFeedbacks('batch-123', 1, 20, null, keyword)

          const call = getSpy.mock.calls[0]
          if (!call) return false
          const [url, config] = call
          const params = (config as { params?: Record<string, string | number> })?.params
          const serializedQuery = `?keyword=${encodeURIComponent(String(params?.keyword ?? ''))}`
          const expectedQuery = `?keyword=${encodeURIComponent(keyword.trim())}`

          return (
            url === '/api/v1/batches/batch-123/feedbacks' &&
            params?.keyword === keyword.trim() &&
            serializedQuery === expectedQuery
          )
        }
      ),
      { numRuns: 100 }
    )
  })

  it('renderiza hasta 20 palabras clave con tamaño proporcional y hace toggle al hacer clic', () => {
    const onWordClick = vi.fn()
    const keywords = Array.from({ length: 25 }, (_, i) => ({
      word: `tema-${i + 1}`,
      frequency: 100 - i * 3,
    }))

    act(() => {
      root?.render(
        <KeywordCloud keywords={keywords} onWordClick={onWordClick} activeKeyword={null} />
      )
    })

    const buttons = container!.querySelectorAll<HTMLButtonElement>('div[role="group"] button')
    expect(buttons.length).toBe(20)

    // Verifica que la palabra más frecuente tenga fuente más grande que la menos frecuente
    const firstSize = parseInt(buttons[0].style.fontSize, 10)
    const lastSize = parseInt(buttons[19].style.fontSize, 10)
    expect(firstSize).toBeGreaterThan(lastSize)

    // Primer clic selecciona la palabra
    act(() => {
      buttons[0].click()
    })
    expect(onWordClick).toHaveBeenCalledWith('tema-1')

    // Re-render con activeKeyword='tema-1' -> segundo clic limpia el filtro (null)
    act(() => {
      root?.render(
        <KeywordCloud
          keywords={keywords}
          onWordClick={onWordClick}
          activeKeyword="tema-1"
        />
      )
    })
    const activeButton = container!.querySelector<HTMLButtonElement>('div[role="group"] button')!
    act(() => {
      activeButton.click()
    })
    expect(onWordClick).toHaveBeenCalledWith(null)
  })

  it('computeKeywordFontSize escala correctamente con frecuencias iguales y distintas', () => {
    expect(computeKeywordFontSize(10, 10, 10)).toBe(26)
    expect(computeKeywordFontSize(10, 1, 10)).toBeGreaterThan(
      computeKeywordFontSize(1, 1, 10)
    )
  })
})
