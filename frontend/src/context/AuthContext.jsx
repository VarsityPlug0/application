import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('cv_token'))
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        if (payload.exp * 1000 < Date.now()) {
          logout()
        } else {
          setUser({ id: payload.id, email: payload.email, name: payload.name, role: payload.role })
        }
      } catch {
        logout()
      }
    }
    setReady(true)
  }, [])

  const login = (token, userData) => {
    localStorage.setItem('cv_token', token)
    setToken(token)
    setUser(userData)
  }

  const logout = () => {
    localStorage.removeItem('cv_token')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, ready, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
