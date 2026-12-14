import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { loginUser } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { validateLoginForm } from '@/utils/validators'
import type { FormValidationErrors } from '@/types'

interface LoginLocationState {
  message?: string
}

interface HttpErrorLike {
  response?: {
    status?: number
    data?: {
      detail?: string
    }
  }
}

/**
 * Formulario de inicio de sesión para usuarios corporativos de Sentify.
 * Requisitos: 1.1, 1.2, 1.3, 1.4, 2.5, 13.3
 */
export const LoginForm: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FormValidationErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const confirmationMessage = (location.state as LoginLocationState | null)?.message

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)

    const errors = validateLoginForm(email, password)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setLoading(true)

    try {
      const response = await loginUser(email.trim(), password)
      login(response.token, response.expires_at, response.company_name)
      navigate('/dashboard', { replace: true })
    } catch (err: unknown) {
      const status = (err as HttpErrorLike)?.response?.status
      if (status === 401) {
        setFormError('Credenciales inválidas. Por favor, inténtalo de nuevo.')
      } else if (status === 423) {
        setFormError(
          'La cuenta ha sido bloqueada temporalmente. Por favor, inténtalo más tarde.'
        )
      } else {
        setFormError('No se pudo iniciar sesión. Por favor, inténtalo de nuevo.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main
      role="main"
      aria-labelledby="login-title"
      className="mx-auto my-16 max-w-md rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm"
    >
      <h1 id="login-title" className="mb-6 text-2xl font-bold tracking-tight">
        Iniciar sesión
      </h1>

      {confirmationMessage && (
        <div
          role="status"
          className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {confirmationMessage}
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate aria-busy={loading} className="space-y-4">
        <div className="text-left">
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Correo electrónico
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Correo electrónico"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            autoComplete="email"
            disabled={loading}
            className={`block w-full rounded-md border px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 ${
              fieldErrors.email ? 'border-red-700' : 'border-slate-300'
            }`}
          />
          {fieldErrors.email && (
            <span
              id="login-email-error"
              role="alert"
              className="mt-1 block text-xs font-medium text-red-700"
            >
              {fieldErrors.email}
            </span>
          )}
        </div>

        <div className="text-left">
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Contraseña
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-label="Contraseña"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
            autoComplete="current-password"
            disabled={loading}
            className={`block w-full rounded-md border px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 ${
              fieldErrors.password ? 'border-red-700' : 'border-slate-300'
            }`}
          />
          {fieldErrors.password && (
            <span
              id="login-password-error"
              role="alert"
              className="mt-1 block text-xs font-medium text-red-700"
            >
              {fieldErrors.password}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-label="Iniciar sesión"
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-slate-500"
        >
          {loading ? (
            <span role="status" aria-label="Iniciando sesión" className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
              Iniciando sesión...
            </span>
          ) : (
            'Iniciar sesión'
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        ¿No tienes cuenta?{' '}
        <Link
          to="/register"
          className="font-medium text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Regístrate aquí
        </Link>
      </p>
    </main>
  )
}

export default LoginForm
