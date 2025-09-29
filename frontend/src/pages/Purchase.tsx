import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIniciarCompra, useConfirmarCompra } from '../hooks/useWallet'
import type { IniciarCompraRequest, ConfirmarCompraRequest } from '../types/api'

const Purchase = () => {
  const navigate = useNavigate()
  const iniciarCompra = useIniciarCompra()
  const confirmarCompra = useConfirmarCompra()
  
  const [step, setStep] = useState<'initiate' | 'confirm'>('initiate')
  const [sessionData, setSessionData] = useState<{
    idSesion: string
    valor: number
    descripcion: string
    expiraEn: string
  } | null>(null)
  
  const [initiateForm, setInitiateForm] = useState<Omit<IniciarCompraRequest, 'valor'> & { valor: number }>({
    documento: '',
    telefono: '',
    valor: 0,
    descripcion: ''
  })
  
  const [confirmForm, setConfirmForm] = useState<ConfirmarCompraRequest>({
    idSesion: '',
    token: ''
  })
  
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateInitiateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!initiateForm.documento || !/^[0-9A-Z]{6,15}$/.test(initiateForm.documento)) {
      newErrors.documento = 'Documento debe tener entre 6 y 15 caracteres alfanuméricos'
    }
    
    if (!initiateForm.telefono || !/^[0-9+()-\s]{7,20}$/.test(initiateForm.telefono)) {
      newErrors.telefono = 'Teléfono debe tener un formato válido (7-20 caracteres)'
    }
    
    if (!initiateForm.valor || initiateForm.valor < 1000 || initiateForm.valor > 10000000) {
      newErrors.valor = 'El valor debe estar entre $1,000 y $10,000,000 COP'
    }
    
    if (!initiateForm.descripcion || initiateForm.descripcion.length < 3) {
      newErrors.descripcion = 'La descripción debe tener al menos 3 caracteres'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const validateConfirmForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!confirmForm.token || !/^[0-9]{6}$/.test(confirmForm.token)) {
      newErrors.token = 'El token debe contener exactamente 6 dígitos'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInitiatePurchase = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateInitiateForm()) {
      return
    }
    
    try {
      const result = await iniciarCompra.mutateAsync(initiateForm)
      setSessionData(result)
      setConfirmForm(prev => ({ ...prev, idSesion: result.idSesion }))
      setStep('confirm')
    } catch (error) {
      console.error('Error al iniciar compra:', error)
    }
  }

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateConfirmForm()) {
      return
    }
    
    try {
      await confirmarCompra.mutateAsync(confirmForm)
      navigate('/balance', { 
        state: { 
          message: 'Compra confirmada exitosamente.',
          documento: initiateForm.documento,
          telefono: initiateForm.telefono
        }
      })
    } catch (error) {
      console.error('Error al confirmar compra:', error)
    }
  }

  const handleInputChange = (field: string, value: string | number) => {
    if (step === 'initiate') {
      setInitiateForm(prev => ({ ...prev, [field]: value }))
    } else {
      setConfirmForm(prev => ({ ...prev, [field]: value }))
    }
    
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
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

  const formatExpirationTime = (expiraEn: string): string => {
    const expiration = new Date(expiraEn)
    const now = new Date()
    const diffMs = expiration.getTime() - now.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    
    if (diffMins <= 0) return 'Expirado'
    return `${diffMins} minutos`
  }

  if (step === 'confirm' && sessionData) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Confirmar Compra
          </h1>
          
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <h3 className="font-semibold text-blue-900 mb-2">Detalles de la Compra</h3>
            <div className="text-sm text-blue-800 space-y-1">
              <p><strong>Valor:</strong> {formatCurrency(sessionData.valor)}</p>
              <p><strong>Descripción:</strong> {sessionData.descripcion}</p>
              <p><strong>Expira en:</strong> {formatExpirationTime(sessionData.expiraEn)}</p>
            </div>
          </div>
          
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-800">
              <strong>Importante:</strong> Se ha enviado un token de confirmación de 6 dígitos a tu correo electrónico. 
              Ingresa el token para completar la compra.
            </p>
          </div>
          
          <form onSubmit={handleConfirmPurchase} className="space-y-6">
            <div>
              <label htmlFor="token" className="form-label">
                Token de Confirmación *
              </label>
              <input
                type="text"
                id="token"
                value={confirmForm.token}
                onChange={(e) => handleInputChange('token', e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={`form-input text-center text-2xl tracking-widest ${errors.token ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="123456"
                maxLength={6}
              />
              {errors.token && (
                <p className="mt-1 text-sm text-red-600">{errors.token}</p>
              )}
              <p className="mt-1 text-sm text-gray-500">
                Ingresa el código de 6 dígitos enviado a tu email
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={confirmarCompra.isPending}
                className="btn btn-success btn-flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {confirmarCompra.isPending ? 'Confirmando...' : 'Confirmar Compra'}
              </button>
              
              <button
                type="button"
                onClick={() => setStep('initiate')}
                className="btn btn-secondary"
              >
                Volver
              </button>
            </div>
          </form>

          {confirmarCompra.isError && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800">
                Error: {confirmarCompra.error?.message || 'Error desconocido al confirmar compra'}
              </p>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Realizar Compra
        </h1>
        
        <form onSubmit={handleInitiatePurchase} className="space-y-6">
          <div>
            <label htmlFor="documento" className="form-label">
              Número de Documento *
            </label>
            <input
              type="text"
              id="documento"
              value={initiateForm.documento}
              onChange={(e) => handleInputChange('documento', e.target.value.toUpperCase())}
              className={`form-input ${errors.documento ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
              placeholder="Ej: 12345678"
              maxLength={15}
            />
            {errors.documento && (
              <p className="mt-1 text-sm text-red-600">{errors.documento}</p>
            )}
          </div>

          <div>
            <label htmlFor="telefono" className="form-label">
              Número de Teléfono *
            </label>
            <input
              type="tel"
              id="telefono"
              value={initiateForm.telefono}
              onChange={(e) => handleInputChange('telefono', e.target.value)}
              className={`form-input ${errors.telefono ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
              placeholder="Ej: 3001234567"
              maxLength={20}
            />
            {errors.telefono && (
              <p className="mt-1 text-sm text-red-600">{errors.telefono}</p>
            )}
          </div>

          <div>
            <label htmlFor="valor" className="form-label">
              Valor de la Compra *
            </label>
            <div className="relative">
              <input
                type="number"
                id="valor"
                value={initiateForm.valor || ''}
                onChange={(e) => handleInputChange('valor', parseInt(e.target.value) || 0)}
                className={`form-input pr-20 ${errors.valor ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="25000"
                min="1000"
                max="10000000"
                step="1000"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <span className="text-gray-500 text-sm">COP</span>
              </div>
            </div>
            {errors.valor && (
              <p className="mt-1 text-sm text-red-600">{errors.valor}</p>
            )}
            <p className="mt-1 text-sm text-gray-500">
              Mínimo: {formatCurrency(1000)} - Máximo: {formatCurrency(10000000)}
            </p>
          </div>

          <div>
            <label htmlFor="descripcion" className="form-label">
              Descripción de la Compra *
            </label>
            <input
              type="text"
              id="descripcion"
              value={initiateForm.descripcion}
              onChange={(e) => handleInputChange('descripcion', e.target.value)}
              className={`form-input ${errors.descripcion ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
              placeholder="Ej: Compra en tienda online"
              maxLength={100}
            />
            {errors.descripcion && (
              <p className="mt-1 text-sm text-red-600">{errors.descripcion}</p>
            )}
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={iniciarCompra.isPending}
              className="btn btn-primary btn-flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {iniciarCompra.isPending ? 'Iniciando Compra...' : 'Iniciar Compra'}
            </button>
            
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </form>

        {iniciarCompra.isError && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-800">
              Error: {iniciarCompra.error?.message || 'Error desconocido al iniciar compra'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Purchase
