import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { useAuth } from '@/hooks/useAuth'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { NotFound } from '@/components/NotFound'
import './App.css'

/**
 * Redirección condicional en la ruta raíz '/':
 * - Si existe sesión válida -> /dashboard
 * - En caso contrario -> /login
 */
const RootRedirect: React.FC = () => {
  const { isAuthenticated } = useAuth()
  return <Navigate to={isAuthenticated() ? '/dashboard' : '/login'} replace />
}

// Placeholders temporales que serán reemplazados en las tareas 7, 11 y 19
const LoginPlaceholder: React.FC = () => <main>Iniciar sesión</main>
const RegisterPlaceholder: React.FC = () => <main>Crear cuenta</main>
const DashboardPlaceholder: React.FC = () => <main>Dashboard</main>
const UploadPlaceholder: React.FC = () => <main>Cargar archivo CSV</main>

/**
 * Definición de rutas de la aplicación.
 * Exportado por separado para facilitar pruebas con MemoryRouter.
 */
export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPlaceholder />} />
      <Route path="/register" element={<RegisterPlaceholder />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPlaceholder />} />
        <Route path="/upload" element={<UploadPlaceholder />} />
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
