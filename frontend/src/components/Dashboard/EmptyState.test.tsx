import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { EmptyState } from './EmptyState'

describe('EmptyState — Property & Unit Tests', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    if (root) {
      act(() => {
        root?.unmount()
      })
    }
    if (container && container.parentNode) {
      container.parentNode.removeChild(container)
    }
    container = null
    root = null
  })

  it('Property 10: EmptyState renderiza siempre el mensaje y el CTA únicamente si se proporciona (numRuns: 100)', () => {
    fc.assert(
      fc.property(fc.string(), fc.boolean(), (message, withCta) => {
        const ctaElement = withCta ? (
          <button type="button">Cargar archivo</button>
        ) : undefined

        act(() => {
          root?.render(<EmptyState message={message} cta={ctaElement} />)
        })

        const statusEl = container!.querySelector('[role="status"]')
        const ctaContainer = container!.querySelector('[data-testid="empty-state-cta"]')

        const hasMessage = statusEl !== null && statusEl.textContent === message
        const ctaMatches = withCta
          ? ctaContainer !== null && ctaContainer.textContent === 'Cargar archivo'
          : ctaContainer === null

        return hasMessage && ctaMatches
      }),
      { numRuns: 100 }
    )
  })

  it('renderiza correctamente el mensaje en español sin CTA', () => {
    act(() => {
      root?.render(<EmptyState message="No se detectaron comentarios urgentes" />)
    })

    const statusEl = container!.querySelector('[role="status"]')
    expect(statusEl).not.toBeNull()
    expect(statusEl?.textContent).toBe('No se detectaron comentarios urgentes')
    expect(container!.querySelector('[data-testid="empty-state-cta"]')).toBeNull()
  })
})
