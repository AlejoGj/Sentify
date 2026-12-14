import { useEffect, useRef, useState } from 'react'
import type { BatchStatusType } from '@/types'

const MAX_RETRIES = 3
const BASE_RETRY_DELAY_MS = 2000

/**
 * Determina si un estado de lote es terminal ('completed' o 'error').
 */
export function isTerminalBatchStatus(status: BatchStatusType): boolean {
  return status === 'completed' || status === 'error'
}

export interface UsePollingResult<T> {
  data: T | null
  isPolling: boolean
  error: unknown | null
}

/**
 * Hook genérico de polling periódico con limpieza automática en unmount
 * y reintentos con back-off exponencial (2 s, 4 s, 8 s) hasta 3 intentos.
 * Requisitos: 4.5, 4.7, 4.8
 */
export function usePolling<T>(
  fetchFn: () => Promise<T>,
  intervalMs: number,
  shouldStop: (result: T) => boolean,
  onError?: (err: unknown) => void,
  enabled: boolean = true
): UsePollingResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [stoppedState, setStoppedState] = useState<boolean>(false)
  const [prevEnabled, setPrevEnabled] = useState<boolean>(enabled)
  const [error, setError] = useState<unknown | null>(null)

  if (prevEnabled !== enabled) {
    setPrevEnabled(enabled)
    setStoppedState(false)
  }

  const fetchFnRef = useRef(fetchFn)
  const shouldStopRef = useRef(shouldStop)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    fetchFnRef.current = fetchFn
    shouldStopRef.current = shouldStop
    onErrorRef.current = onError
  }, [fetchFn, shouldStop, onError])

  useEffect(() => {
    if (!enabled) {
      return
    }

    let cancelled = false
    let stopped = false
    let inFlight = false
    let retryCount = 0
    let intervalId: ReturnType<typeof setInterval> | null = null
    let retryTimeoutId: ReturnType<typeof setTimeout> | null = null

    const clearTimers = () => {
      if (intervalId !== null) {
        clearInterval(intervalId)
        intervalId = null
      }
      if (retryTimeoutId !== null) {
        clearTimeout(retryTimeoutId)
        retryTimeoutId = null
      }
    }

    const startInterval = () => {
      if (stopped || cancelled || intervalId !== null) return
      intervalId = setInterval(() => {
        void executePoll()
      }, intervalMs)
    }

    const executePoll = async () => {
      if (stopped || cancelled || inFlight) return
      inFlight = true

      try {
        const result = await fetchFnRef.current()
        if (cancelled) return

        retryCount = 0
        setError(null)
        setData(result)

        if (shouldStopRef.current(result)) {
          stopped = true
          clearTimers()
          setStoppedState(true)
        } else if (intervalId === null) {
          startInterval()
        }
      } catch (err: unknown) {
        if (cancelled) return

        if (intervalId !== null) {
          clearInterval(intervalId)
          intervalId = null
        }

        if (retryCount < MAX_RETRIES) {
          const delayMs = BASE_RETRY_DELAY_MS * Math.pow(2, retryCount)
          retryCount += 1
          retryTimeoutId = setTimeout(() => {
            retryTimeoutId = null
            void executePoll()
          }, delayMs)
        } else {
          stopped = true
          clearTimers()
          setStoppedState(true)
          setError(err)
          onErrorRef.current?.(err)
        }
      } finally {
        inFlight = false
      }
    }

    startInterval()

    return () => {
      cancelled = true
      stopped = true
      clearTimers()
    }
  }, [intervalMs, enabled])

  return { data, isPolling: enabled && !stoppedState, error }
}

export default usePolling
