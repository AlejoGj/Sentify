import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { act, useContext } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import {
  AuthContext,
  AuthProvider,
  authReducer,
  getInitialAuthState,
  type AuthAction,
} from './AuthContext'
import type { AuthContextValue } from '@/types'

function createFakeJwt(exp: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ exp, sub: 'user-123' }))
  const signature = 'fake-sig'
  return `${header}.${payload}.${signature}`
}

describe('AuthContext & AuthReducer (Unit Tests)', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  beforeEach(() => {
    localStorage.clear()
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
  })

  describe('authReducer', () => {
    it('LOGIN actualiza token, companyName y expiresAt', () => {
      const expDate = new Date('2026-12-31T00:00:00Z')
      const action: AuthAction = {
        type: 'LOGIN',
        payload: {
          token: 'jwt-token-xyz',
          expiresAt: expDate,
          companyName: 'Sentify Corp',
        },
      }

      const state = authReducer(
        { token: null, companyName: null, expiresAt: null },
        action
      )

      expect(state).toEqual({
        token: 'jwt-token-xyz',
        companyName: 'Sentify Corp',
        expiresAt: expDate,
      })
    })

    it('LOGOUT restablece todos los campos a null', () => {
      const state = authReducer(
        {
          token: 'jwt-token-xyz',
          companyName: 'Sentify Corp',
          expiresAt: new Date(),
        },
        { type: 'LOGOUT' }
      )

      expect(state).toEqual({
        token: null,
        companyName: null,
        expiresAt: null,
      })
    })
  })

  describe('getInitialAuthState', () => {
    it('retorna estado vacío si localStorage no contiene sesión', () => {
      const state = getInitialAuthState()
      expect(state).toEqual({
        token: null,
        companyName: null,
        expiresAt: null,
      })
    })

    it('carga sesión desde localStorage si el token es válido y no ha expirado', () => {
      const futureExp = Math.floor(Date.now() / 1000) + 7200
      const token = createFakeJwt(futureExp)
      const expiresAtIso = new Date(futureExp * 1000).toISOString()

      localStorage.setItem('token', token)
      localStorage.setItem('company_name', 'Tech Enterprise')
      localStorage.setItem('expires_at', expiresAtIso)

      const state = getInitialAuthState()
      expect(state.token).toBe(token)
      expect(state.companyName).toBe('Tech Enterprise')
      expect(state.expiresAt?.toISOString()).toBe(expiresAtIso)
    })

    it('purga localStorage y retorna nulls si el token almacenado ya expiró', () => {
      const pastExp = Math.floor(Date.now() / 1000) - 3600
      const token = createFakeJwt(pastExp)

      localStorage.setItem('token', token)
      localStorage.setItem('company_name', 'Empresa Expirada')
      localStorage.setItem('expires_at', new Date(pastExp * 1000).toISOString())

      const state = getInitialAuthState()
      expect(state.token).toBeNull()
      expect(state.companyName).toBeNull()
      expect(state.expiresAt).toBeNull()

      expect(localStorage.getItem('token')).toBeNull()
      expect(localStorage.getItem('company_name')).toBeNull()
      expect(localStorage.getItem('expires_at')).toBeNull()
    })
  })

  describe('AuthProvider', () => {
    it('login() persiste en localStorage y actualiza el estado; logout() limpia localStorage', () => {
      let authRef: AuthContextValue | undefined

      function Consumer() {
        authRef = useContext(AuthContext)
        return null
      }

      act(() => {
        root?.render(
          <AuthProvider>
            <Consumer />
          </AuthProvider>
        )
      })

      expect(authRef).toBeDefined()
      expect(authRef!.isAuthenticated()).toBe(false)

      const futureExp = Math.floor(Date.now() / 1000) + 7200
      const token = createFakeJwt(futureExp)
      const expiresAtIso = new Date(futureExp * 1000).toISOString()

      act(() => {
        authRef!.login(token, expiresAtIso, 'Nova Tech')
      })

      expect(authRef!.token).toBe(token)
      expect(authRef!.companyName).toBe('Nova Tech')
      expect(authRef!.isAuthenticated()).toBe(true)
      expect(localStorage.getItem('token')).toBe(token)
      expect(localStorage.getItem('company_name')).toBe('Nova Tech')
      expect(localStorage.getItem('expires_at')).toBe(expiresAtIso)

      act(() => {
        authRef!.logout()
      })

      expect(authRef!.token).toBeNull()
      expect(authRef!.companyName).toBeNull()
      expect(authRef!.expiresAt).toBeNull()
      expect(authRef!.isAuthenticated()).toBe(false)
      expect(localStorage.getItem('token')).toBeNull()
      expect(localStorage.getItem('company_name')).toBeNull()
      expect(localStorage.getItem('expires_at')).toBeNull()
    })

    it('isAuthenticated() retorna false cuando el token está expirado', () => {
      let authRef: AuthContextValue | undefined
      const pastExp = Math.floor(Date.now() / 1000) - 60
      const expiredToken = createFakeJwt(pastExp)

      function Consumer() {
        authRef = useContext(AuthContext)
        return null
      }

      act(() => {
        root?.render(
          <AuthProvider
            initialState={{
              token: expiredToken,
              companyName: 'Expirada S.A.',
              expiresAt: new Date(pastExp * 1000),
            }}
          >
            <Consumer />
          </AuthProvider>
        )
      })

      expect(authRef).toBeDefined()
      expect(authRef!.isAuthenticated()).toBe(false)
    })
  })
})
