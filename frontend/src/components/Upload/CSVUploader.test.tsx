import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useSearchParams } from 'react-router-dom'
import { CSVUploader } from './CSVUploader'
import * as apiModule from '@/services/api'
import { MAX_FILE_SIZE_BYTES } from '@/utils/validators'

function DashboardStub() {
  const [params] = useSearchParams()
  return <div data-testid="dashboard-stub">Dashboard batch={params.get('batch')}</div>
}

function selectFile(input: HTMLInputElement, file: File) {
  Object.defineProperty(input, 'files', {
    value: [file],
    configurable: true,
  })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('CSVUploader (Unit Tests)', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    vi.useFakeTimers()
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
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  function renderUploader(onUploadComplete?: (batchId: string) => void) {
    act(() => {
      root?.render(
        <MemoryRouter initialEntries={['/upload']}>
          <Routes>
            <Route
              path="/upload"
              element={<CSVUploader onUploadComplete={onUploadComplete} />}
            />
            <Route path="/dashboard" element={<DashboardStub />} />
          </Routes>
        </MemoryRouter>
      )
    })
  }

  it('archivo no-CSV: muestra error y no llama a uploadCSV', async () => {
    const uploadSpy = vi.spyOn(apiModule, 'uploadCSV')
    renderUploader()

    const input = container!.querySelector<HTMLInputElement>('#csv-file-input')!
    const invalidFile = new File(['contenido'], 'documento.txt', {
      type: 'text/plain',
    })

    await act(async () => {
      selectFile(input, invalidFile)
    })

    expect(uploadSpy).not.toHaveBeenCalled()
    const alert = container!.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    expect(alert?.textContent).toContain('.csv')
  })

  it('archivo mayor a 10 MB: muestra error y no llama a uploadCSV', async () => {
    const uploadSpy = vi.spyOn(apiModule, 'uploadCSV')
    renderUploader()

    const input = container!.querySelector<HTMLInputElement>('#csv-file-input')!
    const largeFile = new File(['a'], 'grande.csv', { type: 'text/csv' })
    Object.defineProperty(largeFile, 'size', {
      value: MAX_FILE_SIZE_BYTES + 1,
    })

    await act(async () => {
      selectFile(input, largeFile)
    })

    expect(uploadSpy).not.toHaveBeenCalled()
    const alert = container!.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    expect(alert?.textContent).toContain('10 MB')
  })

  it('upload exitoso: inicia polling, muestra estado "en progreso" y navega a /dashboard al completar', async () => {
    const onComplete = vi.fn()
    const uploadSpy = vi
      .spyOn(apiModule, 'uploadCSV')
      .mockResolvedValueOnce({ batch_id: 'batch-42' })

    const statusSpy = vi
      .spyOn(apiModule, 'getBatchStatus')
      .mockResolvedValueOnce({
        batch_id: 'batch-42',
        status: 'processing',
        total_rows: 100,
        processed_rows: 40,
        error_rows: 0,
        uploaded_at: '2026-10-01T00:00:00Z',
        completed_at: null,
      })
      .mockResolvedValueOnce({
        batch_id: 'batch-42',
        status: 'completed',
        total_rows: 100,
        processed_rows: 100,
        error_rows: 0,
        uploaded_at: '2026-10-01T00:00:00Z',
        completed_at: '2026-10-01T00:01:00Z',
      })

    renderUploader(onComplete)

    const input = container!.querySelector<HTMLInputElement>('#csv-file-input')!
    const validFile = new File(['text\nExcelente servicio'], 'resenas.csv', {
      type: 'text/csv',
    })

    await act(async () => {
      selectFile(input, validFile)
    })

    expect(uploadSpy).toHaveBeenCalledWith(validFile)

    // Primer tick de polling (2 s) -> processing -> muestra "en progreso"
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    expect(statusSpy).toHaveBeenCalledWith('batch-42')
    const statusEl = container!.querySelector('[role="status"]')
    expect(statusEl).not.toBeNull()
    expect(statusEl?.textContent).toContain('en progreso')

    // Segundo tick de polling (2 s) -> completed -> navega a /dashboard?batch=batch-42
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    expect(onComplete).toHaveBeenCalledWith('batch-42')
    expect(container!.textContent).toContain('Dashboard batch=batch-42')
  })

  it('estado error: detiene polling y muestra mensaje de fallo del procesamiento', async () => {
    vi.spyOn(apiModule, 'uploadCSV').mockResolvedValueOnce({ batch_id: 'batch-err' })
    const statusSpy = vi.spyOn(apiModule, 'getBatchStatus').mockResolvedValueOnce({
      batch_id: 'batch-err',
      status: 'error',
      total_rows: 10,
      processed_rows: 0,
      error_rows: 10,
      uploaded_at: '2026-10-01T00:00:00Z',
      completed_at: null,
    })

    renderUploader()

    const input = container!.querySelector<HTMLInputElement>('#csv-file-input')!
    const validFile = new File(['text\nhola'], 'fallo.csv', { type: 'text/csv' })

    await act(async () => {
      selectFile(input, validFile)
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    expect(statusSpy).toHaveBeenCalledTimes(1)
    const alert = container!.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    expect(alert?.textContent).toContain('procesamiento del lote ha fallado')

    // No realiza más llamadas después del estado terminal error
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000)
    })
    expect(statusSpy).toHaveBeenCalledTimes(1)
  })

  it('error HTTP 422: muestra el mensaje específico devuelto por el backend', async () => {
    vi.spyOn(apiModule, 'uploadCSV').mockRejectedValueOnce({
      response: {
        status: 422,
        data: { detail: 'Falta la columna requerida "text" en el CSV.' },
      },
    })

    renderUploader()

    const input = container!.querySelector<HTMLInputElement>('#csv-file-input')!
    const validFile = new File(['otra_columna\nvalor'], 'sin_columna.csv', {
      type: 'text/csv',
    })

    await act(async () => {
      selectFile(input, validFile)
    })

    const alert = container!.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    expect(alert?.textContent).toBe('Falta la columna requerida "text" en el CSV.')
  })
})
