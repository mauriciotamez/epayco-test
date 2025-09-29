import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../contexts/ToastContext'
import Alert from '../components/Alert'
import FormError from '../components/FormError'

const Login = () => {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { showError, showSuccess } = useToast()
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!formData.username || formData.username.length < 3) {
      newErrors.username = 'El nombre de usuario debe tener al menos 3 caracteres'
    }
    
    if (!formData.password || formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    setIsLoading(true)
    
    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'
      const response = await axios.post(`${apiBaseUrl}/auth/login`, formData)
      
      if (response.data.exito) {
        login(response.data.datos.accessToken)
        showSuccess('Sesión iniciada correctamente')
        navigate('/admin-dashboard')
      } else {
        const errorMessage = response.data.mensaje || 'Error al iniciar sesión'
        showError(errorMessage)
        setErrors({ general: errorMessage })
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.mensaje || 'Error al conectar con el servidor'
      showError(errorMessage)
      setErrors({ general: errorMessage })
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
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
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Acceso de Administrador
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Ingresa tus credenciales para acceder al panel de administración
          </p>
        </div>
        
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="form-label">
                Nombre de Usuario
              </label>
              <input
                type="text"
                id="username"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                className={`form-input ${errors.username ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="admin"
                disabled={isLoading}
              />
              <FormError message={errors.username} />
            </div>

            <div>
              <label htmlFor="password" className="form-label">
                Contraseña
              </label>
              <input
                type="password"
                id="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className={`form-input ${errors.password ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                placeholder="••••••••"
                disabled={isLoading}
              />
              <FormError message={errors.password} />
            </div>

            {errors.general && (
              <Alert
                type="error"
                title="Error de Autenticación"
                message={errors.general}
              />
            )}

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={isLoading}
                className="btn btn-primary btn-flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Iniciando Sesión...' : 'Iniciar Sesión'}
              </button>
              
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn btn-secondary"
                disabled={isLoading}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            Credenciales por defecto: <strong>admin</strong> / <strong>admin123</strong>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
