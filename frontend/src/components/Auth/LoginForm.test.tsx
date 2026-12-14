import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LoginForm } from './LoginForm'
import { AuthProvider } from '@/context/AuthContext'
import { useAuth } from '@/hooks/useAuth'
import * as apiModule from '@/services/api'

function createFakeJwt(exp: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ exp, sub: 'user-123' }))
  const signature = 'fake-sig'
  return `${header}.${payload}.${signature}`
}

function setInputValue(input: HTMLInputElement, value: string) {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  nativeSetter?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function DashboardStub() {
  const { companyName } = useAuth()
  return <div data-testid="dashboard-stub">Dashboard — {companyName}</div>
}

describe('LoginForm (Unit Tests)', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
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

  function renderLogin() {
    act(() => {
      root?.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={<LoginForm />} />
              <Route path="/dashboard" element={<DashboardStub />} />
              <Route path="/register" element={<div>Registro</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      )
    })
  }

  it('login exitoso: guarda token, redirige a /dashboard y muestra company_name', async () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    const token = createFakeJwt(futureExp)
    const expiresAt = new Date(futureExp * 1000).toISOString()

    const loginSpy = vi.spyOn(apiModule, 'loginUser').mockResolvedValueOnce({
      token,
      expires_at: expiresAt,
      company_name: 'Acme Analytics',
    })

    renderLogin()

    const emailInput = container!.querySelector<HTMLInputElement>('#login-email')!
    const passwordInput = container!.querySelector<HTMLInputElement>('#login-password')!
    const form = container!.querySelector('form')!

    act(() => {
      setInputValue(emailInput, 'usuario@acme.com')
      setInputValue(passwordInput, 'Password123')
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(loginSpy).toHaveBeenCalledWith('usuario@acme.com', 'Password123')
    expect(localStorage.getItem('token')).toBe(token)
    expect(localStorage.getItem('company_name')).toBe('Acme Analytics')
    expect(container!.textContent).toContain('Dashboard — Acme Analytics')
  })

  it('401: muestra "Credenciales inválidas. Por favor, inténtalo de nuevo."', async () => {
    vi.spyOn(apiModule, 'loginUser').mockRejectedValueOnce({
      response: { status: 401, data: { detail: 'Invalid credentials' } },
    })

    renderLogin()

    const emailInput = container!.querySelector<HTMLInputElement>('#login-email')!
    const passwordInput = container!.querySelector<HTMLInputElement>('#login-password')!
    const form = container!.querySelector('form')!

    act(() => {
      setInputValue(emailInput, 'usuario@acme.com')
      setInputValue(passwordInput, 'WrongPass123')
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    const alert = container!.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    expect(alert?.textContent).toBe(
      'Credenciales inválidas. Por favor, inténtalo de nuevo.'
    )
  })

  it('423: muestra mensaje de cuenta bloqueada temporalmente', async () => {
    vi.spyOn(apiModule, 'loginUser').mockRejectedValueOnce({
      response: { status: 423, data: { detail: 'Account locked' } },
    })

    renderLogin()

    const emailInput = container!.querySelector<HTMLInputElement>('#login-email')!
    const passwordInput = container!.querySelector<HTMLInputElement>('#login-password')!
    const form = container!.querySelector('form')!

    act(() => {
      setInputValue(emailInput, 'locked@acme.com')
      setInputValue(passwordInput, 'Password123')
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    const alert = container!.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    expect(alert?.textContent).toContain('bloqueada temporalmente')
  })

  it('campos vacíos: no envía solicitud HTTP y muestra errores de validación', async () => {
    const loginSpy = vi.spyOn(apiModule, 'loginUser')

    renderLogin()

    const form = container!.querySelector('form')!

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(loginSpy).not.toHaveBeenCalled()
    expect(container!.querySelector('#login-email-error')?.textContent).toContain(
      'obligatorio'
    )
    expect(container!.querySelector('#login-password-error')?.textContent).toContain(
      'al menos 8 caracteres'
    )
  })

  it('muestra spinner visible durante la solicitud en curso', async () => {
    let resolveLogin!: (value: {
      token: string
      expires_at: string
      company_name: string
    }) => void
    const pendingPromise = new Promise<{
      token: string
      expires_at: string
      company_name: string
    }>((resolve) => {
      resolveLogin = resolve
    })

    vi.spyOn(apiModule, 'loginUser').mockReturnValueOnce(pendingPromise)

    renderLogin()

    const emailInput = container!.querySelector<HTMLInputElement>('#login-email')!
    const passwordInput = container!.querySelector<HTMLInputElement>('#login-password')!
    const form = container!.querySelector('form')!

    act(() => {
      setInputValue(emailInput, 'usuario@acme.com')
      setInputValue(passwordInput, 'Password123')
    })

    act(() => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    const spinner = container!.querySelector('[role="status"]')
    expect(spinner).not.toBeNull()
    expect(spinner?.textContent).toContain('Iniciando sesión')
    expect(form.getAttribute('aria-busy')).toBe('true')

    const futureExp = Math.floor(Date.now() / 1000) + 3600
    await act(async () => {
      resolveLogin({
        token: createFakeJwt(futureExp),
        expires_at: new Date(futureExp * 1000).toISOString(),
        company_name: 'Acme Analytics',
      })
    })
  })
})
