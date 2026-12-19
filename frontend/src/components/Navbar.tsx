import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export interface NavbarComponentProps {
  urgentCount?: number
}

/**
 * Barra de navegación principal para usuarios autenticados.
 * Muestra company_name, enlaces a /dashboard, /upload, Panel de Triaje con Badge_Urgencia
 * y botón "Cerrar sesión".
 * Requisitos: 1.8, 10.1, 11.2, 13.1
 */
export const Navbar: React.FC<NavbarComponentProps> = ({ urgentCount = 0 }) => {
  const { companyName, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const isDashboard = location.pathname === '/dashboard'
  const isUpload = location.pathname === '/upload'

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <nav
        aria-label="Navegación principal"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5"
      >
        <div className="flex items-center gap-6">
          <Link
            to="/dashboard"
            aria-label="Sentify Inicio"
            className="text-xl font-bold tracking-tight text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Sentify
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              aria-current={isDashboard ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isDashboard
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Dashboard
            </Link>

            <Link
              to="/upload"
              aria-current={isUpload ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isUpload
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Cargar CSV
            </Link>

            <a
              href="#triage-panel"
              aria-label="Ir al Panel de Triaje"
              onClick={(e) => {
                if (!isDashboard) {
                  e.preventDefault()
                  navigate('/dashboard#triage-panel')
                }
              }}
              className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <span>Panel de Triaje</span>
              {urgentCount > 0 && (
                <span
                  role="status"
                  data-testid="navbar-urgency-badge"
                  aria-label={`${urgentCount} comentarios urgentes en el lote activo`}
                  className="inline-flex items-center rounded-full bg-red-700 px-2 py-0.5 text-xs font-semibold text-white"
                >
                  {urgentCount}
                </span>
              )}
            </a>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {companyName && (
            <span
              data-testid="navbar-company-name"
              className="text-sm font-semibold text-slate-800"
            >
              {companyName}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Cerrar sesión
          </button>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
