import React, { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { useAuth } from '@/hooks/useAuth'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { NotFound } from '@/components/NotFound'
import { Navbar } from '@/components/Navbar'
import { LoginForm } from '@/components/Auth/LoginForm'
import { RegisterForm } from '@/components/Auth/RegisterForm'
import { CSVUploader } from '@/components/Upload/CSVUploader'
import { DashboardPage } from '@/pages/DashboardPage'
import './App.css'

const ROUTE_TITLES: Record<string, string> = {
  '/login': 'Iniciar sesión | Sentify',
  '/register': 'Crear cuenta | Sentify',
  '/dashboard': 'Dashboard | Sentify',
  '/upload': 'Cargar CSV | Sentify',
}

/**
 * Redirección condicional en la ruta raíz '/':
 * - Si existe sesión válida -> /dashboard
 * - En caso contrario -> /login
 */
const RootRedirect: React.FC = () => {
  const { isAuthenticated } = useAuth()
  return <Navigate to={isAuthenticated() ? '/dashboard' : '/login'} replace />
}

const UploadPage: React.FC = () => (
  <div className="min-h-dvh bg-slate-50">
    <Navbar />
    <CSVUploader />
  </div>
)

/**
 * Definición de rutas de la aplicación.
 * Exportado por separado para facilitar pruebas con MemoryRouter.
 */
export const AppRoutes: React.FC = () => {
  const location = useLocation()

  useEffect(() => {
    document.title =
      ROUTE_TITLES[location.pathname] ?? 'Página no encontrada | Sentify'
  }, [location.pathname])

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/register" element={<RegisterForm />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/upload" element={<UploadPage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
