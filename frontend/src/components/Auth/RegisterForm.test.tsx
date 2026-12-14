import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RegisterForm } from './RegisterForm'
import { LoginForm } from './LoginForm'
import { AuthProvider } from '@/context/AuthContext'
import * as apiModule from '@/services/api'

function setInputValue(input: HTMLInputElement, value: string) {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set
  nativeSetter?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('RegisterForm (Unit Tests)', () => {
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

  function renderRegister() {
    act(() => {
      root?.render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/register']}>
            <Routes>
              <Route path="/register" element={<RegisterForm />} />
              <Route path="/login" element={<LoginForm />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      )
    })
  }

  it('registro exitoso: redirige a /login con mensaje de confirmación', async () => {
    const registerSpy = vi
      .spyOn(apiModule, 'registerUser')
      .mockResolvedValueOnce(undefined)

    renderRegister()

    const emailInput = container!.querySelector<HTMLInputElement>('#register-email')!
    const passwordInput = container!.querySelector<HTMLInputElement>('#register-password')!
    const companyInput = container!.querySelector<HTMLInputElement>('#register-company')!
    const form = container!.querySelector('form')!

    act(() => {
      setInputValue(emailInput, 'nuevo@empresa.com')
      setInputValue(passwordInput, 'Password123')
      setInputValue(companyInput, 'Empresa Nueva S.A.')
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(registerSpy).toHaveBeenCalledWith(
      'nuevo@empresa.com',
      'Password123',
      'Empresa Nueva S.A.'
    )
    expect(container!.textContent).toContain('Iniciar sesión')
    expect(container!.querySelector('[role="status"]')?.textContent).toContain(
      'Cuenta creada correctamente'
    )
  })

  it('409: muestra error en el campo email indicando que el correo ya existe', async () => {
    vi.spyOn(apiModule, 'registerUser').mockRejectedValueOnce({
      response: { status: 409, data: { detail: 'Email already registered' } },
    })

    renderRegister()

    const emailInput = container!.querySelector<HTMLInputElement>('#register-email')!
    const passwordInput = container!.querySelector<HTMLInputElement>('#register-password')!
    const companyInput = container!.querySelector<HTMLInputElement>('#register-company')!
    const form = container!.querySelector('form')!

    act(() => {
      setInputValue(emailInput, 'duplicado@empresa.com')
      setInputValue(passwordInput, 'Password123')
      setInputValue(companyInput, 'Empresa S.A.')
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    const emailError = container!.querySelector('#register-email-error')
    expect(emailError).not.toBeNull()
    expect(emailError?.textContent).toContain('ya está registrado')
  })

  it('422: muestra mensaje específico devuelto por el backend (string y lista)', async () => {
    vi.spyOn(apiModule, 'registerUser').mockRejectedValueOnce({
      response: {
        status: 422,
        data: { detail: 'La contraseña no cumple con la política de seguridad' },
      },
    })

    renderRegister()

    const emailInput = container!.querySelector<HTMLInputElement>('#register-email')!
    const passwordInput = container!.querySelector<HTMLInputElement>('#register-password')!
    const companyInput = container!.querySelector<HTMLInputElement>('#register-company')!
    const form = container!.querySelector('form')!

    act(() => {
      setInputValue(emailInput, 'test@empresa.com')
      setInputValue(passwordInput, 'Password123')
      setInputValue(companyInput, 'Empresa S.A.')
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(container!.querySelector('[role="alert"]')?.textContent).toBe(
      'La contraseña no cumple con la política de seguridad'
    )

    // También valida el formato array de errores de FastAPI/Pydantic
    vi.spyOn(apiModule, 'registerUser').mockRejectedValueOnce({
      response: {
        status: 422,
        data: {
          detail: [{ loc: ['body', 'company_name'], msg: 'Nombre de empresa inválido' }],
        },
      },
    })

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(container!.querySelector('#register-company-error')?.textContent).toBe(
      'Nombre de empresa inválido'
    )
  })

  it('campos vacíos: no envía solicitud HTTP y muestra errores de validación', async () => {
    const registerSpy = vi.spyOn(apiModule, 'registerUser')

    renderRegister()

    const form = container!.querySelector('form')!

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(registerSpy).not.toHaveBeenCalled()
    expect(container!.querySelector('#register-email-error')?.textContent).toContain(
      'obligatorio'
    )
    expect(container!.querySelector('#register-password-error')?.textContent).toContain(
      'al menos 8 caracteres'
    )
    expect(container!.querySelector('#register-company-error')?.textContent).toContain(
      'obligatorio'
    )
  })
})
