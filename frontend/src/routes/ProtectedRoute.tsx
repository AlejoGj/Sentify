import React, { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

/**
 * Componente de ruta protegida.
 * Verifica si el usuario está autenticado mediante useAuth().
 * - Si el token es válido: renderiza <Outlet />.
 * - Si existe token pero está expirado: ejecuta logout() y redirige a /login.
 * - Si no existe token: redirige a /login.
 */
export const ProtectedRoute: React.FC = () => {
  const { token, isAuthenticated, logout } = useAuth()
  const authenticated = isAuthenticated()

  useEffect(() => {
    if (token && !authenticated) {
      logout()
    }
  }, [token, authenticated, logout])

  if (!authenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
