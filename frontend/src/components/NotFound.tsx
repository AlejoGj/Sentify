import React from 'react'
import { Link } from 'react-router-dom'

/**
 * Página de error 404 para rutas no encontradas.
 * Cumple con el Requisito 11.4.
 */
export const NotFound: React.FC = () => {
  return (
    <main
      role="main"
      aria-labelledby="not-found-title"
      className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-12 text-center"
    >
      <h1
        id="not-found-title"
        className="mb-2 text-5xl font-bold tracking-tight text-slate-900"
      >
        404
      </h1>
      <p className="mb-6 text-lg text-slate-600">Página no encontrada</p>
      <Link
        to="/dashboard"
        aria-label="Volver al Dashboard"
        className="inline-flex items-center rounded-md bg-blue-700 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        Volver al Dashboard
      </Link>
    </main>
  )
}

export default NotFound
