import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { usePolling, isTerminalBatchStatus } from './usePolling'
import type { BatchStatusType } from '@/types'

describe('usePolling Hook — Unit & Property Tests', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    vi.useFakeTimers()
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

  it('isTerminalBatchStatus retorna true solo para completed y error', () => {
    expect(isTerminalBatchStatus('completed')).toBe(true)
    expect(isTerminalBatchStatus('error')).toBe(true)
    expect(isTerminalBatchStatus('pending')).toBe(false)
    expect(isTerminalBatchStatus('processing')).toBe(false)
  })

  it('Property 3: El polling cesa en cualquier estado terminal del lote (numRuns: 100)', async () => {
    const statusArb = fc.constantFrom<BatchStatusType>(
      'pending',
      'processing',
      'completed',
      'error'
    )
    const terminalArb = fc.constantFrom<BatchStatusType>('completed', 'error')

    // Genera secuencias con al menos un estado terminal
    const sequenceArb = fc
      .tuple(
        fc.array(statusArb, { minLength: 0, maxLength: 4 }),
        terminalArb,
        fc.array(statusArb, { minLength: 0, maxLength: 3 })
      )
      .map(([before, terminal, after]) => [...before, terminal, ...after])

    await fc.assert(
      fc.asyncProperty(sequenceArb, async (sequence) => {
        let callCount = 0
        const firstTerminalIndex = sequence.findIndex((s) =>
          isTerminalBatchStatus(s)
        )

        const fetchFn = vi.fn(async () => {
          const status = sequence[Math.min(callCount, sequence.length - 1)]
          callCount += 1
          return { status }
        })

        function TestConsumer() {
          usePolling(fetchFn, 2000, (res) => isTerminalBatchStatus(res.status))
          return null
        }

        const localContainer = document.createElement('div')
        const localRoot = createRoot(localContainer)

        act(() => {
          localRoot.render(<TestConsumer />)
        })

        // Avanza suficientes ticks para alcanzar el estado terminal y varios ticks adicionales
        const totalTicks = firstTerminalIndex + 4
        for (let i = 0; i < totalTicks; i++) {
          await act(async () => {
            await vi.advanceTimersByTimeAsync(2000)
          })
        }

        const expectedCalls = firstTerminalIndex + 1
        const stoppedProperly = callCount === expectedCalls

        act(() => {
          localRoot.unmount()
        })

        return stoppedProperly
      }),
      { numRuns: 100 }
    )
  })

  it('reintenta hasta 3 veces con back-off exponencial (2 s, 4 s, 8 s) y llama onError', async () => {
    const networkError = new Error('Network failure')
    const fetchFn = vi.fn().mockRejectedValue(networkError)
    const onError = vi.fn()

    function TestConsumer() {
      usePolling(fetchFn, 2000, () => false, onError)
      return null
    }

    act(() => {
      root?.render(<TestConsumer />)
    })

    // Intento inicial en el primer tick (2 s) -> falla, programa reintento 1 en 2 s
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()

    // Reintento 1 a los +2 s -> falla, programa reintento 2 en 4 s
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(fetchFn).toHaveBeenCalledTimes(2)
    expect(onError).not.toHaveBeenCalled()

    // Reintento 2 a los +4 s -> falla, programa reintento 3 en 8 s
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000)
    })
    expect(fetchFn).toHaveBeenCalledTimes(3)
    expect(onError).not.toHaveBeenCalled()

    // Reintento 3 a los +8 s -> falla definitivamente, detiene polling y llama onError
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8000)
    })
    expect(fetchFn).toHaveBeenCalledTimes(4)
    expect(onError).toHaveBeenCalledWith(networkError)

    // Ticks adicionales no deben generar más llamadas
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000)
    })
    expect(fetchFn).toHaveBeenCalledTimes(4)
  })

  it('limpia el intervalo al desmontar el componente para evitar fugas de memoria', async () => {
    const fetchFn = vi
      .fn<() => Promise<{ status: BatchStatusType }>>()
      .mockResolvedValue({ status: 'processing' })

    function TestConsumer() {
      usePolling(fetchFn, 2000, (res) => isTerminalBatchStatus(res.status))
      return null
    }

    act(() => {
      root?.render(<TestConsumer />)
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(fetchFn).toHaveBeenCalledTimes(1)

    act(() => {
      root?.unmount()
    })
    root = null

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000)
    })
    expect(fetchFn).toHaveBeenCalledTimes(1)
  })
})
