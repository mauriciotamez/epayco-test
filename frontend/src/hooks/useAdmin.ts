import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { useAuth } from './useAuth'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'

interface User {
  _id: string
  documento: string
  nombres: string
  email: string
  telefono: string
  saldo: number
  fechaCreacion: string
  fechaActualizacion: string
}

interface Transaction {
  _id: string
  documento: string
  tipo: 'RECARGA' | 'COMPRA'
  valor: number
  descripcion: string
  fecha: string
  clienteId: string
}

interface Stats {
  totalUsuarios: number
  totalTransacciones: number
  volumenTotal: number
  saldoPromedio: number
  transaccionesHoy: number
  volumenHoy: number
}

interface Pagination {
  pagina: number
  limite: number
  total: number
  paginas: number
}

interface UsersResponse {
  usuarios: User[]
  paginacion: Pagination
}

interface TransactionsResponse {
  transacciones: Transaction[]
  paginacion: Pagination
}

export const useUsers = (page = 1, limit = 10, search = '') => {
  const { getAuthHeaders } = useAuth()
  
  return useQuery({
    queryKey: ['users', page, limit, search],
    queryFn: async (): Promise<UsersResponse> => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search })
      })
      
      const response = await axios.get(
        `${API_BASE_URL}/admin/users?${params}`,
        { headers: getAuthHeaders() }
      )
      
      return response.data.datos
    },
    enabled: true,
    staleTime: 0 
  })
}

export const useTransactions = (page = 1, limit = 10, tipo = '', documento = '') => {
  const { getAuthHeaders } = useAuth()
  
  return useQuery({
    queryKey: ['transactions', page, limit, tipo, documento],
    queryFn: async (): Promise<TransactionsResponse> => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(tipo && { tipo }),
        ...(documento && { documento })
      })
      
      const response = await axios.get(
        `${API_BASE_URL}/admin/transactions?${params}`,
        { headers: getAuthHeaders() }
      )
      
      return response.data.datos
    },
    enabled: true
  })
}

export const useStats = () => {
  const { getAuthHeaders } = useAuth()
  
  return useQuery({
    queryKey: ['stats'],
    queryFn: async (): Promise<Stats> => {
      const response = await axios.get(
        `${API_BASE_URL}/admin/stats`,
        { headers: getAuthHeaders() }
      )
      
      return response.data.datos
    },
    enabled: true,
    staleTime: 0, 
    refetchInterval: 30000
  })
}

export const useCreateUser = () => {
  const queryClient = useQueryClient()
  const { getAuthHeaders } = useAuth()
  
  return useMutation({
    mutationFn: async (userData: {
      documento: string
      nombres: string
      email: string
      telefono: string
    }) => {
      const response = await axios.post(
        `${API_BASE_URL}/api/registrocliente`,
        userData,
        { headers: getAuthHeaders() }
      )
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      
      queryClient.refetchQueries({ queryKey: ['users'] })
      queryClient.refetchQueries({ queryKey: ['stats'] })
    },
    onError: (error) => {
      console.error('Error creating user:', error)
    }
  })
}

export const useDeleteUser = () => {
  const queryClient = useQueryClient()
  const { getAuthHeaders } = useAuth()
  
  return useMutation({
    mutationFn: async (userId: string) => {
      const response = await axios.delete(
        `${API_BASE_URL}/admin/users/${userId}`,
        { headers: getAuthHeaders() }
      )
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      
      queryClient.refetchQueries({ queryKey: ['users'] })
      queryClient.refetchQueries({ queryKey: ['stats'] })
    },
    onError: (error) => {
      console.error('Error deleting user:', error)
    }
  })
}
