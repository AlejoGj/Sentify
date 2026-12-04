import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { AuthContext, AuthProvider } from '@/context/AuthContext'
import type { AuthContextValue } from '@/types'

function createFakeJwt(exp: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ exp, sub: 'user-123' }))
  const signature = 'fake-sig'
  return `${header}.${payload}.${signature}`
}

describe('ProtectedRoute', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    localStorage.clear()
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

  function renderRoutesWithAuth(authValue: AuthContextValue, initialEntry = '/dashboard') {
    act(() => {
      root?.render(
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route path="/login" element={<div data-testid="login-page">Página de Login</div>} />
              <Route element={<ProtectedRoute />}>
                <Route
                  path="/dashboard"
                  element={<div data-testid="protected-content">Dashboard Protegido</div>}
                />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      )
    })
  }

  it('sin token: redirige a /login y no renderiza el outlet', () => {
    const logoutSpy = vi.fn()
    const authValue: AuthContextValue = {
      token: null,
      companyName: null,
      expiresAt: null,
      login: vi.fn(),
      logout: logoutSpy,
      isAuthenticated: () => false,
    }

    renderRoutesWithAuth(authValue)

    expect(container?.textContent).toContain('Página de Login')
    expect(container?.textContent).not.toContain('Dashboard Protegido')
    expect(logoutSpy).not.toHaveBeenCalled()
  })

  it('token expirado: llama a logout() y redirige a /login', () => {
    const pastExp = Math.floor(Date.now() / 1000) - 3600
    const expiredToken = createFakeJwt(pastExp)
    const logoutSpy = vi.fn()

    const authValue: AuthContextValue = {
      token: expiredToken,
      companyName: 'Empresa Test',
      expiresAt: new Date(pastExp * 1000),
      login: vi.fn(),
      logout: logoutSpy,
      isAuthenticated: () => false,
    }

    renderRoutesWithAuth(authValue)

    expect(logoutSpy).toHaveBeenCalledTimes(1)
    expect(container?.textContent).toContain('Página de Login')
    expect(container?.textContent).not.toContain('Dashboard Protegido')
  })

  it('token expirado con AuthProvider real: limpia localStorage y redirige a /login', () => {
    const pastExp = Math.floor(Date.now() / 1000) - 3600
    const expiredToken = createFakeJwt(pastExp)
    const expiredDate = new Date(pastExp * 1000)

    localStorage.setItem('token', expiredToken)
    localStorage.setItem('company_name', 'Empresa Expirada')
    localStorage.setItem('expires_at', expiredDate.toISOString())

    act(() => {
      root?.render(
        <AuthProvider
          initialState={{
            token: expiredToken,
            companyName: 'Empresa Expirada',
            expiresAt: expiredDate,
          }}
        >
          <MemoryRouter initialEntries={['/dashboard']}>
            <Routes>
              <Route path="/login" element={<div>Página de Login</div>} />
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<div>Dashboard Protegido</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      )
    })

    expect(container?.textContent).toContain('Página de Login')
    expect(container?.textContent).not.toContain('Dashboard Protegido')
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('company_name')).toBeNull()
    expect(localStorage.getItem('expires_at')).toBeNull()
  })

  it('token válido: renderiza el contenido del outlet', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    const validToken = createFakeJwt(futureExp)
    const logoutSpy = vi.fn()

    const authValue: AuthContextValue = {
      token: validToken,
      companyName: 'Sentify Corp',
      expiresAt: new Date(futureExp * 1000),
      login: vi.fn(),
      logout: logoutSpy,
      isAuthenticated: () => true,
    }

    renderRoutesWithAuth(authValue)

    expect(container?.textContent).toContain('Dashboard Protegido')
    expect(container?.textContent).not.toContain('Página de Login')
    expect(logoutSpy).not.toHaveBeenCalled()
  })
})
