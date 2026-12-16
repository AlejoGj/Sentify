import type { FeedbackItem, SentimentType } from '@/types'

/**
 * Filtra una lista de comentarios por categoría de sentimiento.
 * Si el filtro es null, retorna la lista original completa.
 * Property 4 — Requisitos: 7.4, 9.3
 */
export function filterFeedbacksBySentiment(
  feedbacks: FeedbackItem[],
  sentimentFilter: SentimentType | null
): FeedbackItem[] {
  if (!sentimentFilter) {
    return feedbacks
  }
  return feedbacks.filter((item) => item.sentiment === sentimentFilter)
}

/**
 * Alterna el filtro de sentimiento:
 * - Si se selecciona el mismo sentimiento activo -> vuelve a null (round-trip)
 * - Si se selecciona otro sentimiento -> activa ese sentimiento
 * Property 5 — Requisito: 7.5
 */
export function toggleSentimentFilter(
  currentFilter: SentimentType | null,
  selected: SentimentType | null
): SentimentType | null {
  if (selected === null || currentFilter === selected) {
    return null
  }
  return selected
}

/**
 * Alterna el filtro de palabra clave:
 * - Si se selecciona la misma palabra activa -> vuelve a null (round-trip)
 * - Si se selecciona otra palabra -> activa esa palabra
 * Property 5 — Requisito: 8.4
 */
export function toggleKeywordFilter(
  currentFilter: string | null,
  selected: string | null
): string | null {
  if (selected === null || currentFilter === selected) {
    return null
  }
  return selected
}
