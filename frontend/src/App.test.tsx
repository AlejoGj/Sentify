import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from './App'
import { AuthProvider } from '@/context/AuthContext'
import * as apiModule from '@/services/api'
import type { AuthState } from '@/types'

function createFakeJwt(exp: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ exp, sub: 'user-123' }))
  const signature = 'fake-sig'
  return `${header}.${payload}.${signature}`
}

describe('App Routing & NotFound', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(apiModule, 'getBatches').mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 10,
      total_pages: 0,
    })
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
    localStorage.clear()
    vi.restoreAllMocks()
  })

  function renderAtRoute(route: string, initialState?: AuthState) {
    act(() => {
      root?.render(
        <MemoryRouter key={route} initialEntries={[route]}>
          <AuthProvider initialState={initialState}>
            <AppRoutes />
          </AuthProvider>
        </MemoryRouter>
      )
    })
  }

  it('redirige "/" a /login cuando no hay sesión activa', () => {
    renderAtRoute('/')
    expect(container?.textContent).toContain('Iniciar sesión')
  })

  it('redirige "/" a /dashboard cuando existe un token válido', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    renderAtRoute('/', {
      token: createFakeJwt(futureExp),
      companyName: 'Sentify Corp',
      expiresAt: new Date(futureExp * 1000),
    })
    expect(container?.textContent).toContain('Dashboard')
  })

  it('permite acceder a /login y /register sin autenticación', () => {
    renderAtRoute('/login')
    expect(container?.textContent).toContain('Iniciar sesión')

    renderAtRoute('/register')
    expect(container?.textContent).toContain('Crear cuenta')
  })

  it('protege /dashboard y /upload redirigiendo a /login sin token', () => {
    renderAtRoute('/dashboard')
    expect(container?.textContent).toContain('Iniciar sesión')

    renderAtRoute('/upload')
    expect(container?.textContent).toContain('Iniciar sesión')
  })

  it('permite acceder a /upload con token válido', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    renderAtRoute('/upload', {
      token: createFakeJwt(futureExp),
      companyName: 'Sentify Corp',
      expiresAt: new Date(futureExp * 1000),
    })
    expect(container?.textContent).toContain('Cargar archivo CSV')
  })

  it('muestra la página 404 con mensaje "Página no encontrada" y enlace a /dashboard para rutas inexistentes', () => {
    renderAtRoute('/ruta-que-no-existe')
    expect(container?.textContent).toContain('Página no encontrada')

    const link = container?.querySelector('a[href="/dashboard"]')
    expect(link).not.toBeNull()
  })
})
