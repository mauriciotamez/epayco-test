import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useRecargarBilletera } from '../hooks/useWallet'
import type { RecargaBilleteraRequest } from '../types/api'

const Recharge = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const recargarBilletera = useRecargarBilletera()
  
  const [formData, setFormData] = useState<RecargaBilleteraRequest>({
    documento: '',
    telefono: '',
    valor: 0
  })
  
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Pre-fill form if coming from registration
  useEffect(() => {
    if (location.state?.documento && location.state?.telefono) {
      setFormData(prev => ({
        ...prev,
        documento: location.state.documento,
        telefono: location.state.telefono
      }))
    }
  }, [location.state])

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.documento || !/^[0-9A-Z]{6,15}$/.test(formData.documento)) {
      newErrors.documento = 'Documento debe tener entre 6 y 15 caracteres alfanuméricos'
    }
    
    if (!formData.telefono || !/^[0-9+()-\s]{7,20}$/.test(formData.telefono)) {
      newErrors.telefono = 'Teléfono debe tener un formato válido (7-20 caracteres)'
    }
    
    if (!formData.valor || formData.valor < 1000 || formData.valor > 10000000) {
      newErrors.valor = 'El valor debe estar entre $1,000 y $10,000,000 COP'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    try {
      await recargarBilletera.mutateAsync(formData)
      navigate('/balance', { 
        state: { 
          message: 'Billetera recargada exitosamente.',
          documento: formData.documento,
          telefono: formData.telefono
        }
      })
    } catch (error) {
      console.error('Error al recargar billetera:', error)
    }
  }

  const handleInputChange = (field: keyof RecargaBilleteraRequest, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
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

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Recargar Billetera
        </h1>
        
        {location.state?.message && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm text-green-800">{location.state.message}</p>
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="documento" className="form-label">
              Número de Documento *
            </label>
            <input
              type="text"
              id="documento"
              value={formData.documento}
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
              value={formData.telefono}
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
              Valor a Recargar *
            </label>
            <div className="relative">
              <input
                type="number"
                id="valor"
                value={formData.valor || ''}
                onChange={(e) => handleInputChange('valor', parseInt(e.target.value) || 0)}
                className={`form-input pr-20 ${errors.valor ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="50000"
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

          {/* Quick Amount Buttons */}
          <div>
            <label className="form-label">Cantidades Rápidas</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[10000, 25000, 50000, 100000].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => handleInputChange('valor', amount)}
                  className="btn btn-sm btn-secondary"
                >
                  {formatCurrency(amount)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={recargarBilletera.isPending}
              className="btn btn-success btn-flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {recargarBilletera.isPending ? 'Recargando...' : 'Recargar Billetera'}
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

        {recargarBilletera.isError && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-800">
              Error: {recargarBilletera.error?.message || 'Error desconocido al recargar billetera'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Recharge
