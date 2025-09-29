import { Link } from 'react-router-dom'

const Home = () => {
  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Bienvenido a ePayco Virtual Wallet
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          Tu billetera virtual segura y confiable. Registra tu cuenta, recarga dinero, 
          realiza compras y consulta tu saldo de manera fácil y rápida.
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 grid-cols-2 grid-cols-4 gap-6">
        <div className="card text-center">
          <div className="w-12 h-12 bg-primary-light rounded-lg flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Registro</h3>
          <p className="text-gray-600 mb-4">
            Crea tu cuenta con tus datos personales y obtén acceso inmediato a tu billetera virtual.
          </p>
          <Link to="/register" className="btn btn-primary">
            Registrarse
          </Link>
        </div>

        <div className="card text-center">
          <div className="w-12 h-12 bg-success-light rounded-lg flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Recargar</h3>
          <p className="text-gray-600 mb-4">
            Añade dinero a tu billetera de forma segura y rápida con montos desde $1,000 COP.
          </p>
          <Link to="/recharge" className="btn btn-success">
            Recargar
          </Link>
        </div>

        <div className="card text-center">
          <div className="w-12 h-12 bg-primary-light rounded-lg flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Comprar</h3>
          <p className="text-gray-600 mb-4">
            Realiza compras seguras con confirmación por token de 6 dígitos enviado a tu email.
          </p>
          <Link to="/purchase" className="btn btn-primary">
            Comprar
          </Link>
        </div>

        <div className="card text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Consultar Saldo</h3>
          <p className="text-gray-600 mb-4">
            Revisa tu saldo actual y el historial de tu última transacción en tiempo real.
          </p>
          <Link to="/balance" className="btn btn-secondary">
            Consultar
          </Link>
        </div>
      </div>

      {/* Info Section */}
      <div className="alert alert-info">
        <h2 className="text-lg font-semibold mb-2">
          ¿Cómo funciona?
        </h2>
        <div className="grid grid-cols-1 grid-cols-3 gap-4 text-sm">
          <div>
            <strong>1. Regístrate:</strong> Crea tu cuenta con documento, nombres, email y teléfono.
          </div>
          <div>
            <strong>2. Recarga:</strong> Añade dinero a tu billetera desde $1,000 COP.
          </div>
          <div>
            <strong>3. Compra:</strong> Realiza compras con confirmación por token de seguridad.
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home
