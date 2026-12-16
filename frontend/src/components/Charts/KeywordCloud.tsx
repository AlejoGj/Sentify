/* eslint-disable react-refresh/only-export-components */
import React from 'react'
import { EmptyState } from '@/components/Dashboard/EmptyState'
import type { KeywordCloudProps } from '@/types'

const MIN_FONT_SIZE_PX = 14
const MAX_FONT_SIZE_PX = 38

// Paleta de tonos con contraste WCAG AA (>= 4.5:1 sobre fondo blanco)
const WORD_COLOR_CLASSES = [
  'text-blue-800 hover:bg-blue-50',
  'text-indigo-800 hover:bg-indigo-50',
  'text-slate-800 hover:bg-slate-100',
  'text-teal-800 hover:bg-teal-50',
  'text-cyan-800 hover:bg-cyan-50',
]

export interface ExtendedKeywordCloudProps extends KeywordCloudProps {
  activeKeyword?: string | null
}

/**
 * Calcula el tamaño de fuente proporcional a la frecuencia de aparición.
 */
export function computeKeywordFontSize(
  frequency: number,
  minFreq: number,
  maxFreq: number
): number {
  if (maxFreq <= minFreq) {
    return Math.round((MIN_FONT_SIZE_PX + MAX_FONT_SIZE_PX) / 2)
  }
  const ratio = (frequency - minFreq) / (maxFreq - minFreq)
  return Math.round(MIN_FONT_SIZE_PX + ratio * (MAX_FONT_SIZE_PX - MIN_FONT_SIZE_PX))
}

/**
 * Nube de palabras clave con los 20 términos más frecuentes del lote.
 * Tamaño de fuente proporcional a frequency y soporte de toggle al hacer clic.
 * Requisitos: 8.1, 8.2, 8.3, 8.4, 13.1
 */
export const KeywordCloud: React.FC<ExtendedKeywordCloudProps> = ({
  keywords,
  onWordClick,
  activeKeyword = null,
}) => {
  const topKeywords = [...keywords]
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 20)

  if (topKeywords.length === 0) {
    return (
      <section
        aria-label="Nube de palabras clave"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h2 className="mb-4 text-base font-semibold text-slate-900">
          Palabras clave más frecuentes
        </h2>
        <EmptyState message="No se encontraron palabras clave para este lote." />
      </section>
    )
  }

  const frequencies = topKeywords.map((k) => k.frequency)
  const minFreq = Math.min(...frequencies)
  const maxFreq = Math.max(...frequencies)

  const handleSelect = (word: string) => {
    onWordClick(activeKeyword === word ? null : word)
  }

  return (
    <section
      aria-label="Nube de palabras clave"
      aria-labelledby="keyword-cloud-title"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2
          id="keyword-cloud-title"
          className="text-base font-semibold text-slate-900"
        >
          Palabras clave más frecuentes
        </h2>
        {activeKeyword && (
          <button
            type="button"
            onClick={() => onWordClick(null)}
            aria-label="Quitar filtro de palabra clave"
            className="text-xs font-medium text-blue-700 hover:underline"
          >
            Limpiar filtro ({activeKeyword})
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Nube interactiva de palabras clave"
        className="flex min-h-48 flex-wrap items-center justify-center gap-x-4 gap-y-3 rounded-lg bg-slate-50/70 p-4"
      >
        {topKeywords.map((item, idx) => {
          const isSelected = activeKeyword === item.word
          const fontSize = computeKeywordFontSize(item.frequency, minFreq, maxFreq)
          const colorClass = WORD_COLOR_CLASSES[idx % WORD_COLOR_CLASSES.length]

          return (
            <button
              key={item.word}
              type="button"
              aria-pressed={isSelected}
              aria-label={`Filtrar por palabra clave ${item.word} (${item.frequency} menciones)`}
              onClick={() => handleSelect(item.word)}
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.2 }}
              className={`cursor-pointer rounded-md px-2 py-1 font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isSelected
                  ? 'bg-blue-700 text-white shadow-xs'
                  : colorClass
              }`}
            >
              {item.word}
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default KeywordCloud
