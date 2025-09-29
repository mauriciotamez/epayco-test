import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'

interface AuthState {
  isAuthenticated: boolean
  isLoading: boolean
  token: string | null
}

interface AuthContextType extends AuthState {
  login: (token: string) => void
  logout: () => void
  getAuthHeaders: () => Record<string, string>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    token: null
  })

  useEffect(() => {
    const token = localStorage.getItem('adminToken')
    if (token) {
      setAuthState({
        isAuthenticated: true,
        isLoading: false,
        token
      })
    } else {
      setAuthState({
        isAuthenticated: false,
        isLoading: false,
        token: null
      })
    }
  }, [])

  const login = (token: string) => {
    localStorage.setItem('adminToken', token)
    setAuthState({
      isAuthenticated: true,
      isLoading: false,
      token
    })
  }

  const logout = () => {
    localStorage.removeItem('adminToken')
    setAuthState({
      isAuthenticated: false,
      isLoading: false,
      token: null
    })
  }

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('adminToken')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  const value: AuthContextType = {
    ...authState,
    login,
    logout,
    getAuthHeaders
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
