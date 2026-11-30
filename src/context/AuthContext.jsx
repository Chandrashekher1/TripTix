import { createContext, useState, useEffect, useCallback } from 'react'

const AuthContext = createContext()

function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp < Math.floor(Date.now() / 1000)
  } catch {
    return true
  }
}

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    const t = localStorage.getItem('authorization')
    if (t && isTokenExpired(t)) {
      localStorage.removeItem('authorization')
      localStorage.removeItem('userId')
      return null
    }
    return t || null
  })
  const [userId, setUserId] = useState(localStorage.getItem('userId') || null)
  const [guestExpiresAt, setGuestExpiresAt] = useState(() => {
    const storedExpiry = Number(localStorage.getItem('guestExpiresAt'))
    if (storedExpiry > Date.now()) return storedExpiry
    localStorage.removeItem('guestExpiresAt')
    return null
  })
  const isGuest = !token && Boolean(guestExpiresAt)

  const login = (newToken, newUser) => {
    localStorage.removeItem('guestExpiresAt')
    setGuestExpiresAt(null)
    localStorage.setItem('authorization', newToken)
    localStorage.setItem('userId', newUser)
    setToken(newToken)
    setUserId(newUser)
  }

  const logout = useCallback(() => {
    localStorage.removeItem('authorization')
    localStorage.removeItem('userId')
    localStorage.removeItem('guestExpiresAt')
    setToken(null)
    setUserId(null)
    setGuestExpiresAt(null)
  }, [])

  const loginAsGuest = useCallback(() => {
    const expiresAt = Date.now() + 2 * 60 * 1000
    localStorage.removeItem('authorization')
    localStorage.removeItem('userId')
    localStorage.setItem('guestExpiresAt', String(expiresAt))
    setToken(null)
    setUserId(null)
    setGuestExpiresAt(expiresAt)
  }, [])

  // Auto-logout on token expiry
  useEffect(() => {
    if (!token) return
    const payload = (() => {
      try { return JSON.parse(atob(token.split('.')[1])) } catch { return null }
    })()
    if (!payload?.exp) return
    const msUntilExpiry = payload.exp * 1000 - Date.now()
    if (msUntilExpiry <= 0) { logout(); return }
    const timer = setTimeout(logout, msUntilExpiry)
    return () => clearTimeout(timer)
  }, [token, logout])

  // Sync across tabs
  useEffect(() => {
    const handleStorage = () => {
      const t = localStorage.getItem('authorization')
      setToken(t || null)
      setUserId(localStorage.getItem('userId'))
      const storedExpiry = Number(localStorage.getItem('guestExpiresAt'))
      setGuestExpiresAt(storedExpiry > Date.now() ? storedExpiry : null)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  return (
    <AuthContext.Provider value={{ token, userId, login, logout, isGuest, guestExpiresAt, loginAsGuest }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext
