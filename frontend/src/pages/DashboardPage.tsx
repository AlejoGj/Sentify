import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Navbar } from '@/components/Navbar'
import { BatchHistory } from '@/components/Dashboard/BatchHistory'
import { SummaryCards } from '@/components/Dashboard/SummaryCards'
import { FeedbackList } from '@/components/Dashboard/FeedbackList'
import { SentimentBarChart } from '@/components/Charts/SentimentBarChart'
import { SentimentPieChart } from '@/components/Charts/SentimentPieChart'
import { KeywordCloud } from '@/components/Charts/KeywordCloud'
import { TriagePanel } from '@/components/Triage/TriagePanel'
import { useDashboard } from '@/hooks/useDashboard'
import { getBatches } from '@/services/api'
import { toggleKeywordFilter, toggleSentimentFilter } from '@/utils/filters'
import type { SentimentType } from '@/types'

/**
 * Página principal del Dashboard analítico de Sentify.
 * Integra historial de lotes, tarjetas de resumen, gráficos interactivos,
 * nube de palabras clave, lista paginada de feedbacks y panel de triaje.
 * Requisitos: 5.1, 6.1, 7.1, 8.1, 9.1, 10.1, 11.1, 13.3, 13.4
 */
export const DashboardPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const batchFromUrl = searchParams.get('batch')
  const [latestBatchId, setLatestBatchId] = useState<string | null>(null)

  // Si no hay ?batch= en la URL, intenta seleccionar automáticamente el lote más reciente
  useEffect(() => {
    if (batchFromUrl) return

    let cancelled = false
    const loadLatestBatch = async () => {
      try {
        const res = await getBatches(1, 1)
        if (!cancelled && res.items.length > 0) {
          setLatestBatchId(res.items[0].id)
        }
      } catch {
        // BatchHistory manejará el estado de error o vacío
      }
    }

    void loadLatestBatch()

    return () => {
      cancelled = true
    }
  }, [batchFromUrl])

  const activeBatchId = batchFromUrl ?? latestBatchId

  const { summary, keywords, loading, error, filters, setFilters } =
    useDashboard(activeBatchId)

  const handleSelectBatch = (batchId: string) => {
    setLatestBatchId(batchId)
    setSearchParams({ batch: batchId })
  }

  const handleSegmentClick = (sentiment: SentimentType | null) => {
    setFilters((prev) => ({
      ...prev,
      sentimentFilter: toggleSentimentFilter(prev.sentimentFilter, sentiment),
    }))
  }

  const handleWordClick = (word: string | null) => {
    setFilters((prev) => ({
      ...prev,
      keywordFilter: toggleKeywordFilter(prev.keywordFilter, word),
    }))
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar urgentCount={summary?.urgent_count ?? 0} />

      <main
        role="main"
        aria-labelledby="dashboard-page-title"
        className="mx-auto max-w-7xl space-y-8 px-6 py-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1
              id="dashboard-page-title"
              className="text-2xl font-bold tracking-tight text-slate-900"
            >
              Dashboard analítico
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Explora el historial de archivos cargados, la distribución de
              sentimiento y los comentarios urgentes.
            </p>
          </div>
          <Link
            to="/upload"
            aria-label="Subir nuevo archivo CSV"
            className="inline-flex items-center rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            + Cargar nuevo CSV
          </Link>
        </div>

        <BatchHistory
          onSelect={handleSelectBatch}
          activeBatchId={activeBatchId}
        />

        {activeBatchId && (
          <div className="space-y-8" aria-busy={loading}>
            {loading && !summary && (
              <div
                role="status"
                aria-busy="true"
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <p className="text-sm font-medium text-slate-600">
                  Cargando resultados analíticos del lote...
                </p>
                <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
                  <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            {summary && (
              <>
                <SummaryCards summary={summary} />

                {summary.total_feedbacks > 0 && (
                  <>
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <SentimentBarChart
                        distribution={summary.sentiment_distribution}
                        activeSentiment={filters.sentimentFilter}
                        onSegmentClick={handleSegmentClick}
                      />
                      <SentimentPieChart
                        distribution={summary.sentiment_distribution}
                        activeSentiment={filters.sentimentFilter}
                        onSegmentClick={handleSegmentClick}
                      />
                    </div>

                    <KeywordCloud
                      keywords={keywords}
                      activeKeyword={filters.keywordFilter}
                      onWordClick={handleWordClick}
                    />
                  </>
                )}
              </>
            )}

            <FeedbackList
              batchId={activeBatchId}
              sentimentFilter={filters.sentimentFilter}
              keywordFilter={filters.keywordFilter}
            />

            <TriagePanel batchId={activeBatchId} />
          </div>
        )}
      </main>
    </div>
  )
}

export default DashboardPage
