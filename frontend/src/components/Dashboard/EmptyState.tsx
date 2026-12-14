import React from 'react'
import type { EmptyStateProps } from '@/types'

/**
 * Componente reutilizable de estado vacío.
 * Renderiza siempre `message` dentro de un elemento con `role="status"`
 * y renderiza `cta` únicamente si se proporciona como prop.
 * Requisito: 12.4
 */
export const EmptyState: React.FC<EmptyStateProps> = ({ message, cta }) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <p role="status" className="text-base font-medium text-slate-700">
        {message}
      </p>
      {cta !== undefined && cta !== null && (
        <div data-testid="empty-state-cta" className="mt-4">
          {cta}
        </div>
      )}
    </div>
  )
}

export default EmptyState
