import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from '@/services/api'
import { validateRegisterForm } from '@/utils/validators'
import type { FormValidationErrors } from '@/types'

interface FastApiValidationItem {
  loc?: Array<string | number>
  msg?: string
}

interface HttpErrorLike {
  response?: {
    status?: number
    data?: {
      detail?: string | FastApiValidationItem[]
    }
  }
}

/**
 * Formulario de registro de nueva cuenta corporativa en Sentify.
 * Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 13.3
 */
export const RegisterForm: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FormValidationErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setFormError(null)

    const errors = validateRegisterForm(email, password, companyName)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setLoading(true)

    try {
      await registerUser(email.trim(), password, companyName.trim())
      navigate('/login', {
        replace: true,
        state: {
          message: 'Cuenta creada correctamente. Ya puedes iniciar sesión.',
        },
      })
    } catch (err: unknown) {
      const response = (err as HttpErrorLike)?.response
      const status = response?.status
      const detail = response?.data?.detail

      if (status === 409) {
        setFieldErrors({
          email: 'El correo electrónico ya está registrado.',
        })
      } else if (status === 422) {
        if (typeof detail === 'string') {
          setFormError(detail)
        } else if (Array.isArray(detail) && detail.length > 0) {
          const nextFieldErrors: FormValidationErrors = {}
          const generalMessages: string[] = []

          for (const item of detail) {
            const msg = item.msg ?? 'Error de validación'
            const rawField = item.loc?.[item.loc.length - 1]
            if (rawField === 'email') {
              nextFieldErrors.email = msg
            } else if (rawField === 'password') {
              nextFieldErrors.password = msg
            } else if (rawField === 'company_name' || rawField === 'companyName') {
              nextFieldErrors.companyName = msg
            } else {
              generalMessages.push(msg)
            }
          }

          if (Object.keys(nextFieldErrors).length > 0) {
            setFieldErrors(nextFieldErrors)
          }
          if (generalMessages.length > 0) {
            setFormError(generalMessages.join('. '))
          }
        } else {
          setFormError('Error de validación en los datos proporcionados.')
        }
      } else {
        setFormError('No se pudo completar el registro. Por favor, inténtalo de nuevo.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main
      role="main"
      aria-labelledby="register-title"
      className="mx-auto my-16 max-w-md rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm"
    >
      <h1 id="register-title" className="mb-6 text-2xl font-bold tracking-tight">
        Crear cuenta
      </h1>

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
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Correo electrónico
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Correo electrónico"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
            autoComplete="email"
            disabled={loading}
            className={`block w-full rounded-md border px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 ${
              fieldErrors.email ? 'border-red-700' : 'border-slate-300'
            }`}
          />
          {fieldErrors.email && (
            <span
              id="register-email-error"
              role="alert"
              className="mt-1 block text-xs font-medium text-red-700"
            >
              {fieldErrors.email}
            </span>
          )}
        </div>

        <div className="text-left">
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Contraseña
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-label="Contraseña"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
            autoComplete="new-password"
            disabled={loading}
            className={`block w-full rounded-md border px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 ${
              fieldErrors.password ? 'border-red-700' : 'border-slate-300'
            }`}
          />
          {fieldErrors.password && (
            <span
              id="register-password-error"
              role="alert"
              className="mt-1 block text-xs font-medium text-red-700"
            >
              {fieldErrors.password}
            </span>
          )}
        </div>

        <div className="text-left">
          <label
            htmlFor="register-company"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Nombre de la empresa
          </label>
          <input
            id="register-company"
            name="companyName"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            aria-label="Nombre de la empresa"
            aria-invalid={Boolean(fieldErrors.companyName)}
            aria-describedby={fieldErrors.companyName ? 'register-company-error' : undefined}
            autoComplete="organization"
            disabled={loading}
            className={`block w-full rounded-md border px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 ${
              fieldErrors.companyName ? 'border-red-700' : 'border-slate-300'
            }`}
          />
          {fieldErrors.companyName && (
            <span
              id="register-company-error"
              role="alert"
              className="mt-1 block text-xs font-medium text-red-700"
            >
              {fieldErrors.companyName}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-label="Crear cuenta"
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-slate-500"
        >
          {loading ? (
            <span role="status" aria-label="Creando cuenta" className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
              />
              Creando cuenta...
            </span>
          ) : (
            'Crear cuenta'
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        ¿Ya tienes cuenta?{' '}
        <Link
          to="/login"
          className="font-medium text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Inicia sesión
        </Link>
      </p>
    </main>
  )
}

export default RegisterForm
