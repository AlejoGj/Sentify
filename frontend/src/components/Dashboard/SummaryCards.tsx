import React from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from './EmptyState'
import type { SummaryCardsProps } from '@/types'

/**
 * Tarjetas de resumen numérico del análisis de sentimiento de un lote.
 * Requisitos: 6.1, 6.3, 12.2, 13.2, 13.4
 */
export const SummaryCards: React.FC<SummaryCardsProps> = ({ summary }) => {
  if (summary.total_feedbacks === 0) {
    return (
      <EmptyState
        message="No hay resultados disponibles para este lote."
        cta={
          <Link
            to="/upload"
            aria-label="Cargar un nuevo archivo CSV"
            className="inline-flex items-center rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Cargar nuevo archivo
          </Link>
        }
      />
    )
  }

  const cards = [
    {
      label: 'Total de comentarios',
      ariaLabel: `Total de comentarios: ${summary.total_feedbacks}`,
      value: String(summary.total_feedbacks),
      accentClass: 'text-slate-900',
      borderClass: 'border-slate-200',
    },
    {
      label: 'Positivos',
      ariaLabel: `Porcentaje de comentarios positivos: ${summary.sentiment_percentages.positivo.toFixed(1)}%`,
      value: `${summary.sentiment_percentages.positivo.toFixed(1)}%`,
      subtext: `${summary.sentiment_distribution.positivo} comentarios`,
      accentClass: 'text-emerald-700',
      borderClass: 'border-emerald-200',
    },
    {
      label: 'Neutros',
      ariaLabel: `Porcentaje de comentarios neutros: ${summary.sentiment_percentages.neutro.toFixed(1)}%`,
      value: `${summary.sentiment_percentages.neutro.toFixed(1)}%`,
      subtext: `${summary.sentiment_distribution.neutro} comentarios`,
      accentClass: 'text-amber-800',
      borderClass: 'border-amber-200',
    },
    {
      label: 'Negativos',
      ariaLabel: `Porcentaje de comentarios negativos: ${summary.sentiment_percentages.negativo.toFixed(1)}%`,
      value: `${summary.sentiment_percentages.negativo.toFixed(1)}%`,
      subtext: `${summary.sentiment_distribution.negativo} comentarios`,
      accentClass: 'text-red-700',
      borderClass: 'border-red-200',
    },
    {
      label: 'Urgentes',
      ariaLabel: `Cantidad de comentarios urgentes: ${summary.urgent_count}`,
      value: String(summary.urgent_count),
      subtext: 'Score < -0.7',
      accentClass: summary.urgent_count > 0 ? 'text-red-700' : 'text-slate-700',
      borderClass:
        summary.urgent_count > 0 ? 'border-red-300 bg-red-50/40' : 'border-slate-200',
    },
  ]

  return (
    <section
      aria-label="Resumen de análisis de sentimiento"
      className="grid grid-cols-1 gap-4 xl:grid-cols-5"
    >
      {cards.map((card) => (
        <article
          key={card.label}
          aria-label={card.ariaLabel}
          className={`rounded-xl border bg-white p-5 shadow-xs ${card.borderClass}`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {card.label}
          </p>
          <p className={`mt-2 text-3xl font-bold tracking-tight ${card.accentClass}`}>
            {card.value}
          </p>
          {card.subtext && (
            <p className="mt-1 text-xs text-slate-500">{card.subtext}</p>
          )}
        </article>
      ))}
    </section>
  )
}

export default SummaryCards
