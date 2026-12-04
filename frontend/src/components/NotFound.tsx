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
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        padding: '2rem',
        textAlign: 'center',
      }}
    >
      <h1 id="not-found-title" style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
        404
      </h1>
      <p style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>
        Página no encontrada
      </p>
      <Link
        to="/dashboard"
        aria-label="Volver al Dashboard"
        style={{
          padding: '0.625rem 1.25rem',
          borderRadius: '6px',
          backgroundColor: '#1d4ed8',
          color: '#ffffff',
          textDecoration: 'none',
          fontWeight: 500,
        }}
      >
        Volver al Dashboard
      </Link>
    </main>
  )
}

export default NotFound
