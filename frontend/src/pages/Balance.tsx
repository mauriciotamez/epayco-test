import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useConsultarSaldo } from '../hooks/useWallet'

const Balance = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [documento, setDocumento] = useState('')
  const [telefono, setTelefono] = useState('')
  const [showForm, setShowForm] = useState(true)
  
  const { data: saldoData, isLoading, error, refetch } = useConsultarSaldo(
    documento, 
    telefono, 
    !showForm && !!documento && !!telefono
  )

  // Pre-fill form if coming from other pages
  useEffect(() => {
    if (location.state?.documento && location.state?.telefono) {
      setDocumento(location.state.documento)
      setTelefono(location.state.telefono)
      setShowForm(false)
    }
  }, [location.state])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (documento && telefono) {
      setShowForm(false)
      refetch()
    }
  }

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getTransactionTypeLabel = (tipo: 'RECARGA' | 'COMPRA'): string => {
    return tipo === 'RECARGA' ? 'Recarga' : 'Compra'
  }

  const getTransactionTypeColor = (tipo: 'RECARGA' | 'COMPRA'): string => {
    return tipo === 'RECARGA' ? 'text-green-600' : 'text-red-600'
  }

  return (
    <div className="max-w-4xl mx-auto">
      {location.state?.message && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
          <p className="text-sm text-green-800">{location.state.message}</p>
        </div>
      )}

      {showForm ? (
        <div className="card">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Consultar Saldo
          </h1>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="documento" className="form-label">
                Número de Documento *
              </label>
              <input
                type="text"
                id="documento"
                value={documento}
                onChange={(e) => setDocumento(e.target.value.toUpperCase())}
                className="form-input"
                placeholder="Ej: 12345678"
                maxLength={15}
                required
              />
            </div>

            <div>
              <label htmlFor="telefono" className="form-label">
                Número de Teléfono *
              </label>
              <input
                type="tel"
                id="telefono"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="form-input"
                placeholder="Ej: 3001234567"
                maxLength={20}
                required
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="btn btn-primary btn-flex-1"
              >
                Consultar Saldo
              </button>
              
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn btn-secondary"
              >
                Volver
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Balance Card */}
          <div className="card bg-gradient-to-r from-primary-500 to-primary-600 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-medium mb-2">Saldo Actual</h2>
                {isLoading ? (
                  <div className="animate-pulse">
                    <div className="h-8 bg-primary-400 rounded w-32"></div>
                  </div>
                ) : saldoData ? (
                  <p className="text-3xl font-bold">
                    {formatCurrency(saldoData.saldo)}
                  </p>
                ) : (
                  <p className="text-lg">No disponible</p>
                )}
              </div>
              <button
                onClick={() => setShowForm(true)}
                className="text-primary-100 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
          </div>

          {/* Client Info */}
          {saldoData && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Información del Cliente
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Documento</label>
                  <p className="text-gray-900">{saldoData.documento}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Nombres</label>
                  <p className="text-gray-900">{saldoData.nombres}</p>
                </div>
              </div>
            </div>
          )}

          {/* Last Transaction */}
          {saldoData?.ultimaTransaccion && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Última Transacción
              </h3>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    saldoData.ultimaTransaccion.tipo === 'RECARGA' 
                      ? 'bg-green-100' 
                      : 'bg-red-100'
                  }`}>
                    <svg className={`w-5 h-5 ${
                      saldoData.ultimaTransaccion.tipo === 'RECARGA' 
                        ? 'text-green-600' 
                        : 'text-red-600'
                    }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {saldoData.ultimaTransaccion.tipo === 'RECARGA' ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                      )}
                    </svg>
                  </div>
                  <div>
                    <p className={`font-medium ${getTransactionTypeColor(saldoData.ultimaTransaccion.tipo)}`}>
                      {getTransactionTypeLabel(saldoData.ultimaTransaccion.tipo)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatDate(saldoData.ultimaTransaccion.fecha)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${getTransactionTypeColor(saldoData.ultimaTransaccion.tipo)}`}>
                    {saldoData.ultimaTransaccion.tipo === 'RECARGA' ? '+' : '-'}
                    {formatCurrency(saldoData.ultimaTransaccion.valor)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* No Transactions */}
          {saldoData && !saldoData.ultimaTransaccion && (
            <div className="card text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Sin transacciones
              </h3>
              <p className="text-gray-500 mb-4">
                No se han realizado transacciones en esta cuenta aún.
              </p>
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => navigate('/recharge')}
                  className="btn btn-success"
                >
                  Recargar Billetera
                </button>
                <button
                  onClick={() => navigate('/purchase')}
                  className="btn btn-primary"
                >
                  Realizar Compra
                </button>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="card">
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Error al consultar saldo
                </h3>
                <p className="text-gray-500 mb-4">
                  {error.message || 'No se pudo obtener la información del saldo'}
                </p>
                <button
                  onClick={() => setShowForm(true)}
                  className="btn btn-primary"
                >
                  Intentar de Nuevo
                </button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="card">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/3"></div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Balance
