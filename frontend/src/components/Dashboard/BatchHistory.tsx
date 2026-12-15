import React from 'react'
import { Link } from 'react-router-dom'
import { useBatches } from '@/hooks/useBatches'
import { EmptyState } from './EmptyState'
import type { BatchRowProps, BatchStatusType } from '@/types'

const STATUS_LABELS: Record<BatchStatusType, string> = {
  pending: 'Pendiente',
  processing: 'En progreso',
  completed: 'Completado',
  error: 'Error',
}

const STATUS_STYLES: Record<BatchStatusType, string> = {
  pending: 'bg-slate-200 text-slate-800',
  processing: 'bg-blue-100 text-blue-900',
  completed: 'bg-emerald-100 text-emerald-900',
  error: 'bg-red-100 text-red-900',
}

function formatUploadDate(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export interface ExtendedBatchRowProps extends BatchRowProps {
  isSelected?: boolean
}

/**
 * Fila individual del historial de lotes.
 * Muestra Badge_Urgencia si y solo si urgent_count > 0 (Property 8).
 */
export const BatchRow: React.FC<ExtendedBatchRowProps> = ({
  batch,
  onSelect,
  isSelected = false,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTableRowElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(batch.id)
    }
  }

  return (
    <tr
      tabIndex={0}
      role="row"
      aria-selected={isSelected}
      aria-label={`Seleccionar lote ${batch.filename}`}
      onClick={() => onSelect(batch.id)}
      onKeyDown={handleKeyDown}
      className={`cursor-pointer border-b border-slate-200 transition-colors hover:bg-blue-50/70 focus-visible:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-700 ${
        isSelected ? 'bg-blue-50' : 'bg-white'
      }`}
    >
      <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-900">
        <span>{batch.filename}</span>
        {batch.urgent_count > 0 && (
          <span
            role="status"
            data-testid="urgency-badge"
            aria-label={`${batch.urgent_count} comentarios urgentes`}
            className="ml-2 inline-flex items-center rounded-full bg-red-700 px-2.5 py-0.5 text-xs font-semibold text-white"
          >
            {batch.urgent_count} urgente{batch.urgent_count === 1 ? '' : 's'}
          </span>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
        {formatUploadDate(batch.uploaded_at)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-sm">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            STATUS_STYLES[batch.status]
          }`}
        >
          {STATUS_LABELS[batch.status]}
        </span>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-slate-700">
        {batch.total_rows}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-slate-700">
        {batch.processed_rows}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-slate-700">
        {batch.error_rows}
      </td>
    </tr>
  )
}

export interface BatchHistoryProps {
  onSelect: (batchId: string) => void
  activeBatchId?: string | null
}

/**
 * Historial paginado de lotes cargados con indicador de urgencia.
 * Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 10.5, 13.1, 13.4
 */
export const BatchHistory: React.FC<BatchHistoryProps> = ({
  onSelect,
  activeBatchId = null,
}) => {
  const { data, loading, error, page, setPage } = useBatches(1, 10)

  if (loading && !data) {
    return (
      <section
        aria-label="Historial de lotes"
        aria-busy="true"
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <p className="text-sm text-slate-600">Cargando historial de lotes...</p>
        <div className="mt-4 space-y-3">
          <div className="h-8 animate-pulse rounded bg-slate-100" />
          <div className="h-8 animate-pulse rounded bg-slate-100" />
          <div className="h-8 animate-pulse rounded bg-slate-100" />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section aria-label="Historial de lotes">
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      </section>
    )
  }

  if (!data || data.items.length === 0) {
    return (
      <section aria-label="Historial de lotes">
        <EmptyState
          message="Aún no has cargado ningún archivo CSV para analizar."
          cta={
            <Link
              to="/upload"
              aria-label="Cargar archivo CSV"
              className="inline-flex items-center rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Cargar archivo CSV
            </Link>
          }
        />
      </section>
    )
  }

  const totalPages = Math.max(1, data.total_pages)

  return (
    <section
      aria-labelledby="batch-history-title"
      aria-busy={loading}
      className="rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h2
          id="batch-history-title"
          className="text-lg font-semibold text-slate-900"
        >
          Historial de lotes
        </h2>
        <span className="text-xs font-medium text-slate-500">
          Total: {data.total}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50">
            <tr>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Archivo
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Fecha de carga
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Estado
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Total
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Procesadas
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Errores
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data.items.map((batch) => (
              <BatchRow
                key={batch.id}
                batch={batch}
                onSelect={onSelect}
                isSelected={batch.id === activeBatchId}
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3">
        <span className="text-sm text-slate-600">
          Página {page} de {totalPages}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Anterior
          </button>
          <button
            type="button"
            aria-label="Página siguiente"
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

export default BatchHistory
