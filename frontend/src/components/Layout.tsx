import { Link, useLocation } from 'react-router-dom'
import { useHealthCheck } from '../hooks/useWallet'
import { useAuth } from '../hooks/useAuth'

const Layout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation()
  const { data: healthData, isLoading: healthLoading } = useHealthCheck()
  const { isAuthenticated, logout } = useAuth()

  const navigation = [
    { name: 'Inicio', href: '/', current: location.pathname === '/' },
    { name: 'Registro', href: '/register', current: location.pathname === '/register' },
    { name: 'Recargar', href: '/recharge', current: location.pathname === '/recharge' },
    { name: 'Comprar', href: '/purchase', current: location.pathname === '/purchase' },
    { name: 'Saldo', href: '/balance', current: location.pathname === '/balance' },
  ]

  // Add admin link if authenticated
  if (isAuthenticated) {
    navigation.push({ 
      name: 'Admin Dashboard', 
      href: '/admin-dashboard', 
      current: location.pathname === '/admin-dashboard' 
    })
  }

  const getHealthStatus = () => {
    if (healthLoading) return { text: 'Conectando...', class: 'connecting' }
    if (healthData) return { text: 'Conectado', class: 'connected' }
    return { text: 'Desconectado', class: 'disconnected' }
  }

  const healthStatus = getHealthStatus()

  return (
    <div>
      {/* Header */}
      <header className="header">
        <div className="container">
          <div className="header-content">
            <h1 className="logo">
              ePayco Virtual Wallet
            </h1>
            
            <div className="header-actions">
              {/* Health Status */}
              <div className="health-status">
                <div className={`health-indicator ${healthStatus.class}`} />
                <span>{healthStatus.text}</span>
              </div>

              {/* Auth Status */}
              {isAuthenticated ? (
                <button
                  onClick={logout}
                  className="btn btn-sm btn-danger"
                >
                  Cerrar Sesión
                </button>
              ) : (
                <Link to="/login" className="btn btn-sm btn-primary">
                  Login Admin
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="nav">
        <div className="container">
          <ul className="nav-list">
            {navigation.map((item) => (
              <li key={item.name}>
                <Link
                  to={item.href}
                  className={`nav-link ${item.current ? 'active' : ''}`}
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <div className="container">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <p>ePayco Virtual Wallet System - Desarrollado con React, TypeScript y TanStack Query</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Layout
