import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  type ChartOptions,
  type ActiveElement,
  type ChartEvent,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import type { SentimentChartProps, SentimentType } from '@/types'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

const SENTIMENT_ORDER: SentimentType[] = ['positivo', 'neutro', 'negativo']
const SENTIMENT_LABELS = ['Positivo', 'Neutro', 'Negativo']

// Colores con contraste WCAG AA (>= 4.5:1 sobre fondo blanco)
const SENTIMENT_COLORS = ['#15803d', '#a16207', '#b91c1c']
const SENTIMENT_HOVER_COLORS = ['#166534', '#854d0e', '#991b1b']

export interface SentimentBarChartProps extends SentimentChartProps {
  activeSentiment?: SentimentType | null
}

/**
 * Gráfico de barras con la distribución absoluta de sentimientos (Chart.js).
 * Permite hacer clic en una barra para filtrar la lista de feedbacks.
 * Requisitos: 7.1, 7.4, 7.5, 13.2
 */
export const SentimentBarChart: React.FC<SentimentBarChartProps> = ({
  distribution,
  onSegmentClick,
  activeSentiment = null,
}) => {
  const data = {
    labels: SENTIMENT_LABELS,
    datasets: [
      {
        label: 'Cantidad de comentarios',
        data: [distribution.positivo, distribution.neutro, distribution.negativo],
        backgroundColor: SENTIMENT_COLORS,
        hoverBackgroundColor: SENTIMENT_HOVER_COLORS,
        borderRadius: 6,
      },
    ],
  }

  const options: ChartOptions<'bar'> = {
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
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.label}: ${ctx.parsed.y ?? 0} comentarios`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0,
        },
      },
    },
  }

  return (
    <section
      aria-labelledby="bar-chart-title"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="bar-chart-title"
          className="text-base font-semibold text-slate-900"
        >
          Distribución de sentimientos
        </h2>
        {activeSentiment && (
          <button
            type="button"
            onClick={() => onSegmentClick(null)}
            aria-label="Quitar filtro de sentimiento"
            className="text-xs font-medium text-blue-700 hover:underline"
          >
            Limpiar filtro ({activeSentiment})
          </button>
        )}
      </div>
      <div className="h-64">
        <Bar
          data={data}
          options={options}
          aria-label="Gráfico de barras de distribución de sentimientos"
        />
      </div>
    </section>
  )
}

export default SentimentBarChart
