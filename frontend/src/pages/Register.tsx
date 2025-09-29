import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRegistrarCliente } from '../hooks/useWallet'
import type { RegistroClienteRequest } from '../types/api'

const Register = () => {
  const navigate = useNavigate()
  const registrarCliente = useRegistrarCliente()
  
  const [formData, setFormData] = useState<RegistroClienteRequest>({
    documento: '',
    nombres: '',
    email: '',
    telefono: ''
  })
  
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.documento || !/^[0-9A-Z]{6,15}$/.test(formData.documento)) {
      newErrors.documento = 'Documento debe tener entre 6 y 15 caracteres alfanuméricos'
    }
    
    if (!formData.nombres || formData.nombres.length < 2 || formData.nombres.length > 100) {
      newErrors.nombres = 'Nombres deben tener entre 2 y 100 caracteres'
    }
    
    if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Debe proporcionar un email válido'
    }
    
    if (!formData.telefono || !/^[0-9+()-\s]{7,20}$/.test(formData.telefono)) {
      newErrors.telefono = 'Teléfono debe tener un formato válido (7-20 caracteres)'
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
      await registrarCliente.mutateAsync(formData)
      navigate('/recharge', { 
        state: { 
          message: 'Cliente registrado exitosamente. Ahora puedes recargar tu billetera.',
          documento: formData.documento,
          telefono: formData.telefono
        }
      })
    } catch (error) {
      console.error('Error al registrar cliente:', error)
    }
  }

  const handleInputChange = (field: keyof RegistroClienteRequest, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Registro de Cliente
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="form-group">
            <label htmlFor="documento" className="form-label">
              Número de Documento *
            </label>
            <input
              type="text"
              id="documento"
              value={formData.documento}
              onChange={(e) => handleInputChange('documento', e.target.value.toUpperCase())}
              className={`form-input ${errors.documento ? 'error' : ''}`}
              placeholder="Ej: 12345678"
              maxLength={15}
            />
            {errors.documento && (
              <p className="form-error">{errors.documento}</p>
            )}
            <p className="form-help">
              6-15 caracteres alfanuméricos
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="nombres" className="form-label">
              Nombres Completos *
            </label>
            <input
              type="text"
              id="nombres"
              value={formData.nombres}
              onChange={(e) => handleInputChange('nombres', e.target.value)}
              className={`form-input ${errors.nombres ? 'error' : ''}`}
              placeholder="Ej: Juan Carlos Pérez"
              maxLength={100}
            />
            {errors.nombres && (
              <p className="form-error">{errors.nombres}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email" className="form-label">
              Correo Electrónico *
            </label>
            <input
              type="email"
              id="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              className={`form-input ${errors.email ? 'error' : ''}`}
              placeholder="Ej: juan.perez@email.com"
            />
            {errors.email && (
              <p className="form-error">{errors.email}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="telefono" className="form-label">
              Número de Teléfono *
            </label>
            <input
              type="tel"
              id="telefono"
              value={formData.telefono}
              onChange={(e) => handleInputChange('telefono', e.target.value)}
              className={`form-input ${errors.telefono ? 'error' : ''}`}
              placeholder="Ej: 3001234567"
              maxLength={20}
            />
            {errors.telefono && (
              <p className="form-error">{errors.telefono}</p>
            )}
            <p className="form-help">
              7-20 caracteres, puede incluir +, (), -, espacios
            </p>
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={registrarCliente.isPending}
              className="btn btn-primary btn-flex-1"
            >
              {registrarCliente.isPending ? 'Registrando...' : 'Registrar Cliente'}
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

        {registrarCliente.isError && (
          <div className="alert alert-danger mt-4">
            <p>
              Error: {registrarCliente.error?.message || 'Error desconocido al registrar cliente'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Register
