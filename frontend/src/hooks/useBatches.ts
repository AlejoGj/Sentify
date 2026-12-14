import { useCallback, useEffect, useState } from 'react'
import { getBatches } from '@/services/api'
import type { BatchListItem, PaginatedResponse } from '@/types'

export interface UseBatchesResult {
  data: PaginatedResponse<BatchListItem> | null
  loading: boolean
  error: string | null
  page: number
  setPage: React.Dispatch<React.SetStateAction<number>>
  refresh: () => void
}

/**
 * Hook para cargar el historial paginado de lotes del usuario autenticado.
 * Recarga automáticamente al cambiar de página.
 * Requisitos: 5.1, 5.6
 */
export function useBatches(
  initialPage: number = 1,
  pageSize: number = 10
): UseBatchesResult {
  const [page, setPage] = useState<number>(initialPage)
  const [data, setData] = useState<PaginatedResponse<BatchListItem> | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState<number>(0)

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let cancelled = false

    const fetchBatches = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await getBatches(page, pageSize)
        if (!cancelled) {
          setData(response)
        }
      } catch {
        if (!cancelled) {
          setError('No se pudo cargar el historial de lotes.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchBatches()

    return () => {
      cancelled = true
    }
  }, [page, pageSize, refreshTick])

  return { data, loading, error, page, setPage, refresh }
}

export default useBatches
