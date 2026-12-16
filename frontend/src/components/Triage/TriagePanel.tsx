import React, { useEffect, useState } from 'react'
import { getBatchTriage } from '@/services/api'
import { EmptyState } from '@/components/Dashboard/EmptyState'
import type { FeedbackItem, PaginatedResponse, TriagePanelProps } from '@/types'

const URGENCY_THRESHOLD = -0.7
const TRIAGE_PAGE_SIZE = 10

/**
 * Panel de Triaje de Urgencia: muestra feedbacks críticos (score < -0.7)
 * ordenados del más negativo al menos negativo, paginados de 10 en 10.
 * Requisitos: 10.1, 10.2, 10.3, 10.4, 12.3, 13.3
 */
export const TriagePanel: React.FC<TriagePanelProps> = ({ batchId }) => {
  const [page, setPage] = useState<number>(1)
  const [prevBatchId, setPrevBatchId] = useState<string>(batchId)
  const [data, setData] = useState<PaginatedResponse<FeedbackItem> | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  if (prevBatchId !== batchId) {
    setPrevBatchId(batchId)
    setPage(1)
  }

  useEffect(() => {
    let cancelled = false

    const loadTriage = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await getBatchTriage(batchId, page, TRIAGE_PAGE_SIZE)
        if (!cancelled) {
          setData(response)
        }
      } catch {
        if (!cancelled) {
          setError('No se pudo cargar el panel de triaje de urgencia.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadTriage()

    return () => {
      cancelled = true
    }
  }, [batchId, page])

  if (loading) {
    return (
      <section
        id="triage-panel"
        aria-label="Panel de triaje de urgencia"
        aria-busy="true"
        role="status"
        className="rounded-xl border border-red-200 bg-white p-6 shadow-xs"
      >
        <p className="text-sm font-medium text-slate-600">
          Cargando comentarios urgentes...
        </p>
        <div className="mt-4 space-y-3" data-testid="triage-skeleton">
          <div className="h-16 animate-pulse rounded-lg bg-red-50" />
          <div className="h-16 animate-pulse rounded-lg bg-red-50" />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section id="triage-panel" aria-label="Panel de triaje de urgencia">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      </section>
    )
  }

  const urgentItems = (data?.items ?? [])
    .filter((item) => item.score < URGENCY_THRESHOLD)
    .sort((a, b) => a.score - b.score)

  if (urgentItems.length === 0) {
    return (
      <section
        id="triage-panel"
        aria-labelledby="triage-title"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h2
          id="triage-title"
          className="mb-4 text-lg font-semibold text-slate-900"
        >
          Panel de triaje de urgencia
        </h2>
        <EmptyState message="No se detectaron comentarios urgentes" />
      </section>
    )
  }

  const totalPages = Math.max(1, data?.total_pages ?? 1)

  return (
    <section
      id="triage-panel"
      aria-labelledby="triage-title"
      className="rounded-xl border border-red-200 bg-white p-6 shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2
            id="triage-title"
            className="text-lg font-semibold text-slate-900"
          >
            Panel de triaje de urgencia
          </h2>
          <span
            role="status"
            aria-label={`${data?.total ?? urgentItems.length} comentarios urgentes`}
            className="inline-flex rounded-full bg-red-700 px-2.5 py-0.5 text-xs font-semibold text-white"
          >
            {data?.total ?? urgentItems.length} urgente
            {(data?.total ?? urgentItems.length) === 1 ? '' : 's'}
          </span>
        </div>
        <span className="text-xs font-medium text-red-800">
          Ordenados por criticidad (Score &lt; -0.7)
        </span>
      </div>

      <div className="space-y-3">
        {urgentItems.map((item) => (
          <article
            key={item.id}
            data-testid="triage-item"
            className="rounded-lg border border-red-200 bg-red-50/40 p-4"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex rounded-full bg-red-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                Urgente
              </span>
              <span
                data-testid="triage-score"
                className="text-xs font-bold text-red-800"
              >
                Score: {item.score.toFixed(2)}
              </span>
            </div>

            <p
              data-testid="triage-text"
              className="text-sm leading-relaxed text-slate-900"
            >
              {item.original_text}
            </p>

            <div
              data-testid="triage-keywords"
              className="mt-3 flex flex-wrap gap-1.5"
              aria-label="Palabras clave del comentario urgente"
            >
              {item.keywords.map((kw, idx) => (
                <span
                  key={`${item.id}-tkw-${idx}`}
                  className="rounded bg-white px-2 py-0.5 text-xs font-medium text-red-900 ring-1 ring-red-200"
                >
                  {kw}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-red-100 pt-4">
        <span className="text-sm text-slate-600">
          Página {page} de {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Página anterior de triaje"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Anterior
          </button>
          <button
            type="button"
            aria-label="Página siguiente de triaje"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </div>
    </section>
  )
}

export default TriagePanel
