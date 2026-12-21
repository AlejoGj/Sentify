import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { ChartOptions } from 'chart.js'
import { AuthProvider } from '@/context/AuthContext'
import { Navbar } from '@/components/Navbar'
import { FeedbackList } from '@/components/Dashboard/FeedbackList'
import * as apiModule from '@/services/api'

let capturedBarOptions: ChartOptions<'bar'> | undefined

vi.mock('react-chartjs-2', () => ({
  Bar: (props: { options?: ChartOptions<'bar'>; 'aria-label'?: string }) => {
    capturedBarOptions = props.options
    return <canvas data-testid="bar-canvas" aria-label={props['aria-label']} />
  },
  Pie: (props: { 'aria-label'?: string }) => (
    <canvas data-testid="pie-canvas" aria-label={props['aria-label']} />
  ),
}))

import { DashboardPage } from './DashboardPage'

function createFakeJwt(exp: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ exp, sub: 'user-123' }))
  return `${header}.${payload}.sig`
}

describe('DashboardPage & Navbar — Unit & Property Tests', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    capturedBarOptions = undefined
    localStorage.clear()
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
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('Navbar muestra company_name, Badge_Urgencia y "Cerrar sesión" limpia localStorage y redirige a /login', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    const token = createFakeJwt(futureExp)
    localStorage.setItem('token', token)
    localStorage.setItem('company_name', 'Sentify Enterprise')
    localStorage.setItem('expires_at', new Date(futureExp * 1000).toISOString())

    act(() => {
      root?.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/dashboard']}>
            <Routes>
              <Route path="/dashboard" element={<Navbar urgentCount={4} />} />
              <Route path="/login" element={<div>Login Redirected</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      )
    })

    expect(
      container!.querySelector('[data-testid="navbar-company-name"]')?.textContent
    ).toBe('Sentify Enterprise')
    expect(
      container!.querySelector('[data-testid="navbar-urgency-badge"]')?.textContent
    ).toBe('4')

    const logoutBtn = container!.querySelector<HTMLButtonElement>(
      'button[aria-label="Cerrar sesión"]'
    )!
    act(() => {
      logoutBtn.click()
    })

    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('company_name')).toBeNull()
    expect(container!.textContent).toContain('Login Redirected')
  })

  it('Property 11: Operaciones asíncronas muestran indicador de carga mientras loading === true y desaparece al terminar (numRuns: 100)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 12 }),
        async (batchId) => {
          let resolveFn!: (value: {
            items: never[]
            total: number
            page: number
            page_size: number
            total_pages: number
          }) => void
          const pending = new Promise<{
            items: never[]
            total: number
            page: number
            page_size: number
            total_pages: number
          }>((resolve) => {
            resolveFn = resolve
          })

          vi.spyOn(apiModule, 'getBatchFeedbacks').mockReturnValueOnce(pending)

          const localDiv = document.createElement('div')
          const localRoot = createRoot(localDiv)

          act(() => {
            localRoot.render(
              <MemoryRouter>
                <FeedbackList
                  batchId={batchId}
                  sentimentFilter={null}
                  keywordFilter={null}
                />
              </MemoryRouter>
            )
          })

          const loadingIndicator =
            localDiv.querySelector('[aria-busy="true"]') ??
            localDiv.querySelector('[role="status"]')
          const visibleWhileLoading = loadingIndicator !== null

          await act(async () => {
            resolveFn({
              items: [],
              total: 0,
              page: 1,
              page_size: 20,
              total_pages: 0,
            })
          })

          const busyAfterDone = localDiv.querySelector('[aria-busy="true"]')

          act(() => {
            localRoot.unmount()
          })

          return visibleWhileLoading && busyAfterDone === null
        }
      ),
      { numRuns: 100 }
    )
  })

  it('DashboardPage integra filtros: click en segmento de gráfico y keyword activa y desactiva filtros (toggle)', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    const token = createFakeJwt(futureExp)

    vi.spyOn(apiModule, 'getBatches').mockResolvedValue({
      items: [
        {
          id: 'batch-10',
          filename: 'q4.csv',
          status: 'completed',
          total_rows: 10,
          processed_rows: 10,
          error_rows: 0,
          uploaded_at: '2026-10-01T10:00:00Z',
          completed_at: '2026-10-01T10:01:00Z',
          urgent_count: 1,
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
      total_pages: 1,
    })

    vi.spyOn(apiModule, 'getBatchSummary').mockResolvedValue({
      batch_id: 'batch-10',
      total_feedbacks: 2,
      sentiment_distribution: { positivo: 1, neutro: 0, negativo: 1 },
      sentiment_percentages: { positivo: 50, neutro: 0, negativo: 50 },
      urgent_count: 1,
    })

    vi.spyOn(apiModule, 'getBatchKeywords').mockResolvedValue([
      { word: 'entrega', frequency: 8 },
    ])

    const feedbacksSpy = vi.spyOn(apiModule, 'getBatchFeedbacks').mockResolvedValue({
      items: [
        {
          id: 'f-1',
          original_text: 'Excelente entrega',
          sentiment: 'positivo',
          score: 0.9,
          keywords: ['entrega'],
          analyzed_at: '2026-10-01T10:00:00Z',
        },
        {
          id: 'f-2',
          original_text: 'Entrega muy mala',
          sentiment: 'negativo',
          score: -0.9,
          keywords: ['entrega'],
          analyzed_at: '2026-10-01T10:00:00Z',
        },
      ],
      total: 2,
      page: 1,
      page_size: 20,
      total_pages: 1,
    })

    vi.spyOn(apiModule, 'getBatchTriage').mockResolvedValue({
      items: [
        {
          id: 'f-2',
          original_text: 'Entrega muy mala',
          sentiment: 'negativo',
          score: -0.9,
          keywords: ['entrega'],
          analyzed_at: '2026-10-01T10:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      page_size: 10,
      total_pages: 1,
    })

    await act(async () => {
      root?.render(
        <AuthProvider
          initialState={{
            token,
            companyName: 'Sentify Corp',
            expiresAt: new Date(futureExp * 1000),
          }}
        >
          <MemoryRouter initialEntries={['/dashboard?batch=batch-10']}>
            <Routes>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      )
    })

    // Verifica Badge_Urgencia en Navbar
    expect(
      container!.querySelector('[data-testid="navbar-urgency-badge"]')?.textContent
    ).toBe('1')

    // Click en segmento 2 ('negativo') del gráfico de barras -> activa sentimentFilter
    await act(async () => {
      capturedBarOptions?.onClick?.(
        {} as never,
        [{ datasetIndex: 0, index: 2, element: {} as never }],
        {} as never
      )
    })
    expect(feedbacksSpy).toHaveBeenLastCalledWith('batch-10', 1, 20, 'negativo', null)

    // Segundo click en el mismo segmento -> quita sentimentFilter
    await act(async () => {
      capturedBarOptions?.onClick?.(
        {} as never,
        [{ datasetIndex: 0, index: 2, element: {} as never }],
        {} as never
      )
    })
    expect(feedbacksSpy).toHaveBeenLastCalledWith('batch-10', 1, 20, null, null)

    // Click en keyword 'entrega' -> activa keywordFilter
    const kwButton = container!.querySelector<HTMLButtonElement>(
      'div[role="group"] button'
    )!
    await act(async () => {
      kwButton.click()
    })
    expect(feedbacksSpy).toHaveBeenLastCalledWith('batch-10', 1, 20, null, 'entrega')

    // Segundo click en 'entrega' -> quita keywordFilter
    const kwButtonAgain = container!.querySelector<HTMLButtonElement>(
      'div[role="group"] button'
    )!
    await act(async () => {
      kwButtonAgain.click()
    })
    expect(feedbacksSpy).toHaveBeenLastCalledWith('batch-10', 1, 20, null, null)
  })
})
