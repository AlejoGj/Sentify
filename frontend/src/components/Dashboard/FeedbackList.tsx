import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBatchFeedbacks } from '@/services/api'
import { filterFeedbacksBySentiment } from '@/utils/filters'
import { EmptyState } from './EmptyState'
import type {
  FeedbackItem,
  FeedbackListProps,
  PaginatedResponse,
  SentimentType,
} from '@/types'

const SENTIMENT_BADGE_STYLES: Record<SentimentType, string> = {
  positivo: 'bg-emerald-700 text-white',
  neutro: 'bg-amber-700 text-white',
  negativo: 'bg-red-700 text-white',
}

const SENTIMENT_LABELS: Record<SentimentType, string> = {
  positivo: 'Positivo',
  neutro: 'Neutro',
  negativo: 'Negativo',
}

export interface FeedbackCardProps {
  feedback: FeedbackItem
}

/**
 * Tarjeta individual de un comentario analizado.
 * Muestra siempre: texto original completo, badge de sentimiento, score y keywords.
 * Property 7 — Requisito: 9.2
 */
export const FeedbackCard: React.FC<FeedbackCardProps> = ({ feedback }) => {
  return (
    <article
      data-testid="feedback-item"
      className="rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span
          data-testid="sentiment-badge"
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            SENTIMENT_BADGE_STYLES[feedback.sentiment]
          }`}
        >
          {SENTIMENT_LABELS[feedback.sentiment]}
        </span>
        <span
          data-testid="feedback-score"
          className="text-xs font-semibold text-slate-700"
        >
          Score: {feedback.score.toFixed(2)}
        </span>
      </div>

      <p
        data-testid="feedback-text"
        className="text-sm leading-relaxed text-slate-900"
      >
        {feedback.original_text}
      </p>

      <div
        data-testid="feedback-keywords"
        className="mt-3 flex flex-wrap gap-1.5"
        aria-label="Palabras clave asociadas"
      >
        {feedback.keywords.length > 0 ? (
          feedback.keywords.map((kw, idx) => (
            <span
              key={`${feedback.id}-kw-${idx}`}
              className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
            >
              {kw}
            </span>
          ))
        ) : (
          <span className="text-xs text-slate-400">Sin palabras clave</span>
        )}
      </div>
    </article>
  )
}

const PAGE_SIZE = 20

/**
 * Lista paginada de comentarios con filtros de sentimiento y palabra clave.
 * Requisitos: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 12.2, 13.3, 13.4
 */
export const FeedbackList: React.FC<FeedbackListProps> = ({
  batchId,
  sentimentFilter,
  keywordFilter,
}) => {
  const [page, setPage] = useState<number>(1)
  const [prevKey, setPrevKey] = useState<string>(
    `${batchId}|${sentimentFilter ?? ''}|${keywordFilter ?? ''}`
  )
  const [data, setData] = useState<PaginatedResponse<FeedbackItem> | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const filterKey = `${batchId}|${sentimentFilter ?? ''}|${keywordFilter ?? ''}`
  if (prevKey !== filterKey) {
    setPrevKey(filterKey)
    setPage(1)
  }

  useEffect(() => {
    let cancelled = false

    const loadFeedbacks = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await getBatchFeedbacks(
          batchId,
          page,
          PAGE_SIZE,
          sentimentFilter,
          keywordFilter
        )
        if (!cancelled) {
          setData(res)
        }
      } catch {
        if (!cancelled) {
          setError('No se pudieron cargar los comentarios del lote.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadFeedbacks()

    return () => {
      cancelled = true
    }
  }, [batchId, page, sentimentFilter, keywordFilter])

  if (loading) {
    return (
      <section
        aria-label="Lista de comentarios"
        aria-busy="true"
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <p className="text-sm font-medium text-slate-600">
          Cargando comentarios...
        </p>
        <div className="mt-4 space-y-3" data-testid="feedback-skeleton">
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section aria-label="Lista de comentarios">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      </section>
    )
  }

  const visibleItems = data
    ? filterFeedbacksBySentiment(data.items, sentimentFilter)
    : []

  if (visibleItems.length === 0) {
    const hasFilters = Boolean(sentimentFilter || keywordFilter)
    return (
      <section aria-label="Lista de comentarios">
        <EmptyState
          message={
            hasFilters
              ? 'No se encontraron comentarios que coincidan con los filtros aplicados.'
              : 'No hay comentarios procesados para este lote.'
          }
          cta={
            !hasFilters ? (
              <Link
                to="/upload"
                aria-label="Cargar un nuevo archivo CSV"
                className="inline-flex items-center rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800"
              >
                Cargar nuevo archivo
              </Link>
            ) : undefined
          }
        />
      </section>
    )
  }

  const totalPages = Math.max(1, data?.total_pages ?? 1)

  return (
    <section
      aria-labelledby="feedback-list-title"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="feedback-list-title"
          className="text-lg font-semibold text-slate-900"
        >
          Comentarios analizados
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          {sentimentFilter && (
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-medium text-blue-900">
              Sentimiento: {SENTIMENT_LABELS[sentimentFilter]}
            </span>
          )}
          {keywordFilter && (
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-medium text-indigo-900">
              Palabra clave: {keywordFilter}
            </span>
          )}
          <span className="font-medium">Total: {data?.total ?? visibleItems.length}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="space-y-3">
          {visibleItems.map((feedback) => (
            <FeedbackCard key={feedback.id} feedback={feedback} />
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
        <span className="text-sm text-slate-600">
          Página {page} de {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Página anterior de comentarios"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Anterior
          </button>
          <button
            type="button"
            aria-label="Página siguiente de comentarios"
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

export default FeedbackList
