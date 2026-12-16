import React from 'react'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type ChartOptions,
  type ActiveElement,
  type ChartEvent,
} from 'chart.js'
import { Pie } from 'react-chartjs-2'
import type { SentimentChartProps, SentimentType } from '@/types'

ChartJS.register(ArcElement, Tooltip, Legend)

const SENTIMENT_ORDER: SentimentType[] = ['positivo', 'neutro', 'negativo']
const SENTIMENT_LABELS = ['Positivo', 'Neutro', 'Negativo']

// Colores con contraste WCAG AA (>= 4.5:1 sobre fondo blanco)
const SENTIMENT_COLORS = ['#15803d', '#a16207', '#b91c1c']
const SENTIMENT_HOVER_COLORS = ['#166534', '#854d0e', '#991b1b']

export interface SentimentPieChartProps extends SentimentChartProps {
  activeSentiment?: SentimentType | null
}

/**
 * Gráfico circular (torta) con la distribución porcentual de sentimientos (Chart.js).
 * Tooltip muestra conteo exacto y porcentaje. Click filtra por sentimiento.
 * Requisitos: 7.2, 7.3, 7.4, 7.5, 13.2
 */
export const SentimentPieChart: React.FC<SentimentPieChartProps> = ({
  distribution,
  onSegmentClick,
  activeSentiment = null,
}) => {
  const counts = [
    distribution.positivo,
    distribution.neutro,
    distribution.negativo,
  ]
  const total = counts.reduce((acc, value) => acc + value, 0)

  const data = {
    labels: SENTIMENT_LABELS,
    datasets: [
      {
        label: 'Porcentaje de comentarios',
        data: counts,
        backgroundColor: SENTIMENT_COLORS,
        hoverBackgroundColor: SENTIMENT_HOVER_COLORS,
        borderColor: '#ffffff',
        borderWidth: 2,
      },
    ],
  }

  const options: ChartOptions<'pie'> = {
    responsive: true,
    maintainAspectRatio: false,
    onClick: (_event: ChartEvent, elements: ActiveElement[]) => {
      if (elements.length > 0) {
        const index = elements[0].index
        const clickedSentiment = SENTIMENT_ORDER[index]
        if (clickedSentiment) {
          onSegmentClick(
            activeSentiment === clickedSentiment ? null : clickedSentiment
          )
        }
      }
    },
    plugins: {
      legend: {
        position: 'bottom',
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const count = Number(ctx.parsed) || 0
            const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0'
            return `${ctx.label}: ${count} (${percentage}%)`
          },
        },
      },
    },
  }

  return (
    <section
      aria-labelledby="pie-chart-title"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="pie-chart-title"
          className="text-base font-semibold text-slate-900"
        >
          Proporción de sentimientos
        </h2>
        {activeSentiment && (
          <button
            type="button"
            onClick={() => onSegmentClick(null)}
            aria-label="Quitar filtro de sentimiento en gráfico circular"
            className="text-xs font-medium text-blue-700 hover:underline"
          >
            Limpiar filtro ({activeSentiment})
          </button>
        )}
      </div>
      <div className="h-64">
        <Pie
          data={data}
          options={options}
          aria-label="Gráfico circular de porcentajes de sentimiento"
        />
      </div>
    </section>
  )
}

export default SentimentPieChart
