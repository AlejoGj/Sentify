import { useEffect, useRef, useState } from 'react'
import {
  getBatchFeedbacks,
  getBatchKeywords,
  getBatchSummary,
} from '@/services/api'
import type {
  BatchSummary,
  DashboardFilters,
  FeedbackItem,
  KeywordItem,
  PaginatedResponse,
} from '@/types'

export interface UseDashboardResult {
  summary: BatchSummary | null
  keywords: KeywordItem[]
  feedbacks: PaginatedResponse<FeedbackItem> | null
  loading: boolean
  error: string | null
  filters: DashboardFilters
  setFilters: React.Dispatch<React.SetStateAction<DashboardFilters>>
}

/**
 * Hook principal del dashboard analítico para un lote seleccionado.
 * - Carga summary, keywords y feedbacks en paralelo cuando cambia batchId.
 * - Re-ejecuta el fetch de feedbacks cuando cambian sentimentFilter o keywordFilter.
 * Requisitos: 6.1, 7.1, 8.1, 9.1
 */
export function useDashboard(
  batchId: string | null,
  pageSize: number = 20
): UseDashboardResult {
  const [summary, setSummary] = useState<BatchSummary | null>(null)
  const [keywords, setKeywords] = useState<KeywordItem[]>([])
  const [feedbacks, setFeedbacks] = useState<PaginatedResponse<FeedbackItem> | null>(
    null
  )
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<DashboardFilters>({
    activeBatchId: batchId,
    sentimentFilter: null,
    keywordFilter: null,
  })

  // Restablece filtros al cambiar el batchId activo
  if (filters.activeBatchId !== batchId) {
    setFilters({
      activeBatchId: batchId,
      sentimentFilter: null,
      keywordFilter: null,
    })
  }

  // Evita doble fetch de feedbacks justo después de la carga inicial de batchId
  const skipNextFilterFetchRef = useRef<boolean>(false)

  // Carga paralela de summary, keywords y feedbacks al cambiar batchId
  useEffect(() => {
    if (!batchId) {
      return
    }

    let cancelled = false
    skipNextFilterFetchRef.current = true

    const fetchInitialDashboard = async () => {
      setLoading(true)
      setError(null)
      try {
        const [summaryRes, keywordsRes, feedbacksRes] = await Promise.all([
          getBatchSummary(batchId),
          getBatchKeywords(batchId),
          getBatchFeedbacks(batchId, 1, pageSize, null, null),
        ])
        if (!cancelled) {
          setSummary(summaryRes)
          setKeywords(keywordsRes)
          setFeedbacks(feedbacksRes)
        }
      } catch {
        if (!cancelled) {
          setError('No se pudieron cargar los datos analíticos del lote.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchInitialDashboard()

    return () => {
      cancelled = true
    }
  }, [batchId, pageSize])

  // Re-fetch de feedbacks al cambiar los filtros de sentimiento o palabra clave
  useEffect(() => {
    if (!batchId) return

    if (skipNextFilterFetchRef.current) {
      skipNextFilterFetchRef.current = false
      return
    }

    let cancelled = false

    const fetchFilteredFeedbacks = async () => {
      setLoading(true)
      setError(null)
      try {
        const feedbacksRes = await getBatchFeedbacks(
          batchId,
          1,
          pageSize,
          filters.sentimentFilter,
          filters.keywordFilter
        )
        if (!cancelled) {
          setFeedbacks(feedbacksRes)
        }
      } catch {
        if (!cancelled) {
          setError('No se pudieron cargar los comentarios filtrados.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchFilteredFeedbacks()

    return () => {
      cancelled = true
    }
  }, [batchId, pageSize, filters.sentimentFilter, filters.keywordFilter])

  if (!batchId) {
    return {
      summary: null,
      keywords: [],
      feedbacks: null,
      loading: false,
      error: null,
      filters,
      setFilters,
    }
  }

  return {
    summary,
    keywords,
    feedbacks,
    loading,
    error,
    filters,
    setFilters,
  }
}

export default useDashboard
