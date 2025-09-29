import { useState } from 'react'
import { useUsers, useTransactions, useStats, useDeleteUser, useCreateUser } from '../hooks/useAdmin'
import { useToast } from '../contexts/ToastContext'

const AdminDashboard = () => {
  const { showError, showSuccess } = useToast()
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'transactions' | 'monitoring'>('overview')
  const [usersPage, setUsersPage] = useState(1)
  const [transactionsPage, setTransactionsPage] = useState(1)
  const [usersSearch, setUsersSearch] = useState('')
  const [transactionsFilter, setTransactionsFilter] = useState({ tipo: '', documento: '' })
  const [showAddUserForm, setShowAddUserForm] = useState(false)
  const [newUser, setNewUser] = useState({
    documento: '',
    nombres: '',
    email: '',
    telefono: ''
  })
  
  const { data: usersData, isLoading: usersLoading, refetch: refetchUsers } = useUsers(usersPage, 10, usersSearch)
  const { data: transactionsData, isLoading: transactionsLoading, refetch: refetchTransactions } = useTransactions(
    transactionsPage, 
    10, 
    transactionsFilter.tipo, 
    transactionsFilter.documento
  )
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useStats()
  const deleteUserMutation = useDeleteUser()
  const createUserMutation = useCreateUser()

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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (window.confirm(`¿Estás seguro de que quieres eliminar al usuario ${userName}? Esta acción no se puede deshacer.`)) {
      try {
        await deleteUserMutation.mutateAsync(userId)
        showSuccess('Usuario eliminado exitosamente')
      } catch (error) {
        showError('Error al eliminar el usuario')
      }
    }
  }

  const handleEditUser = (userId: string) => {
    alert(`Editar usuario ${userId} - Funcionalidad en desarrollo`)
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!newUser.documento || !newUser.nombres || !newUser.email || !newUser.telefono) {
      showError('Por favor completa todos los campos')
      return
    }

    try {
      await createUserMutation.mutateAsync(newUser)
      showSuccess('Usuario creado exitosamente')
      setNewUser({ documento: '', nombres: '', email: '', telefono: '' })
      setShowAddUserForm(false)
    } catch (error: any) {
      const errorMessage = error.response?.data?.mensaje || 'Error al crear el usuario'
      showError(errorMessage)
    }
  }

  const handleCancelAddUser = () => {
    setNewUser({ documento: '', nombres: '', email: '', telefono: '' })
    setShowAddUserForm(false)
  }

  const handleRefresh = async () => {
    await Promise.all([
      refetchUsers(),
      refetchStats(),
      refetchTransactions()
    ])
  }


  const monitoringLinks = [
    {
      name: 'Prometheus',
      description: 'Métricas del sistema y monitoreo de rendimiento',
      url: 'http://localhost:9090',
      icon: '📊'
    },
    {
      name: 'Grafana',
      description: 'Dashboards y visualización de datos',
      url: 'http://localhost:3003',
      icon: '📈'
    },
    {
      name: 'Swagger API',
      description: 'Documentación interactiva de la API',
      url: 'http://localhost:3001/api/docs',
      icon: '📚'
    }
  ]

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div className="admin-header">
        <div className="container">
          <div className="admin-header-content">
            <div className="flex items-center">
              <h1 className="admin-title">Panel de Administración</h1>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handleRefresh}
                className="btn btn-sm btn-secondary"
                title="Actualizar datos"
              >
                🔄 Actualizar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-tabs-container">
        <div className="container">
          {/* Navigation Tabs */}
          <nav className="admin-tab-nav">
            <div className="admin-tab-list">
              {[
                { id: 'overview', name: 'Resumen', icon: '📊' },
                { id: 'users', name: 'Usuarios', icon: '👥' },
                { id: 'transactions', name: 'Transacciones', icon: '💳' },
                { id: 'monitoring', name: 'Monitoreo', icon: '🔍' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`admin-tab-button ${activeTab === tab.id ? 'active' : ''}`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.name}</span>
                </button>
              ))}
            </div>
          </nav>

          {/* Tab Content */}
          <div className="admin-tab-content">
            {activeTab === 'overview' && (
              <div className="admin-section">
                <h2 className="admin-section-title">Resumen del Sistema</h2>
                
                {statsLoading ? (
                  <div className="admin-loading-grid">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="card admin-loading-card">
                        <div className="admin-loading-line short"></div>
                        <div className="admin-loading-line medium"></div>
                      </div>
                    ))}
                  </div>
                ) : stats ? (
                  <div className="admin-stats-grid">
                  <div className="card">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon primary">
                        <span>👥</span>
                      </div>
                      <div className="admin-stat-content">
                        <p className="admin-stat-label">Total Usuarios</p>
                        <p className="admin-stat-value">{stats?.totalUsuarios || 0}</p>
                      </div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon success">
                        <span>💳</span>
                      </div>
                      <div className="admin-stat-content">
                        <p className="admin-stat-label">Total Transacciones</p>
                        <p className="admin-stat-value">{stats?.totalTransacciones || 0}</p>
                      </div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon primary">
                        <span>💰</span>
                      </div>
                      <div className="admin-stat-content">
                        <p className="admin-stat-label">Volumen Total</p>
                        <p className="admin-stat-value">{formatCurrency(stats?.volumenTotal || 0)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon warning">
                        <span>📊</span>
                      </div>
                      <div className="admin-stat-content">
                        <p className="admin-stat-label">Saldo Promedio</p>
                        <p className="admin-stat-value">{formatCurrency(stats?.saldoPromedio || 0)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon danger">
                        <span>📈</span>
                      </div>
                      <div className="admin-stat-content">
                        <p className="admin-stat-label">Transacciones Hoy</p>
                        <p className="admin-stat-value">{stats?.transaccionesHoy || 0}</p>
                      </div>
                    </div>
                  </div>

                  <div className="card">
                    <div className="admin-stat-card">
                      <div className="admin-stat-icon primary">
                        <span>💵</span>
                      </div>
                      <div className="admin-stat-content">
                        <p className="admin-stat-label">Volumen Hoy</p>
                        <p className="admin-stat-value">{formatCurrency(stats?.volumenHoy || 0)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="card text-center">
                  <p className="text-gray-500 m-0">Error al cargar las estadísticas</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="admin-section">
              <div className="admin-section-header">
                <h2 className="admin-section-title">Gestión de Usuarios</h2>
                <button 
                  onClick={() => setShowAddUserForm(true)}
                  className="btn btn-primary"
                >
                  + Agregar Usuario
                </button>
              </div>

              {/* Search */}
              <div className="card">
                <div className="admin-search-container">
                  <div className="admin-search-input">
                    <input
                      type="text"
                      placeholder="Buscar usuarios por documento, nombre, email o teléfono..."
                      value={usersSearch}
                      onChange={(e) => setUsersSearch(e.target.value)}
                      className="form-input"
                    />
                  </div>
                </div>
              </div>

              {/* Add User Form */}
              {showAddUserForm && (
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Agregar Nuevo Usuario</h3>
                  <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
                    <div className="admin-form-grid">
                      <div>
                        <label className="form-label">Documento</label>
                        <input
                          type="text"
                          value={newUser.documento}
                          onChange={(e) => setNewUser(prev => ({ ...prev, documento: e.target.value }))}
                          className="form-input"
                          placeholder="12345678"
                          required
                        />
                      </div>
                      <div>
                        <label className="form-label">Nombres Completos</label>
                        <input
                          type="text"
                          value={newUser.nombres}
                          onChange={(e) => setNewUser(prev => ({ ...prev, nombres: e.target.value }))}
                          className="form-input"
                          placeholder="Juan Carlos Pérez"
                          required
                        />
                      </div>
                      <div>
                        <label className="form-label">Email</label>
                        <input
                          type="email"
                          value={newUser.email}
                          onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                          className="form-input"
                          placeholder="juan@email.com"
                          required
                        />
                      </div>
                      <div>
                        <label className="form-label">Teléfono</label>
                        <input
                          type="text"
                          value={newUser.telefono}
                          onChange={(e) => setNewUser(prev => ({ ...prev, telefono: e.target.value }))}
                          className="form-input"
                          placeholder="3001234567"
                          required
                        />
                      </div>
                    </div>
                    <div className="admin-form-actions">
                      <button
                        type="submit"
                        disabled={createUserMutation.isPending}
                        className="btn btn-primary"
                      >
                        {createUserMutation.isPending ? 'Creando...' : 'Crear Usuario'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelAddUser}
                        className="btn btn-secondary"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Users Table */}
              <div className="card">
                {usersLoading ? (
                  <div className="animate-pulse space-y-4">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="h-16 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                ) : usersData ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usuario</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Documento</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teléfono</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Saldo</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha Creación</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {usersData?.usuarios?.map((user: any) => (
                          <tr key={user._id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{user.nombres}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.documento}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.telefono}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{formatCurrency(user.saldo)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(user.fechaCreacion)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleEditUser(user._id)}
                                  className="btn btn-secondary text-xs"
                                >
                                  Editar
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(user._id, user.nombres)}
                                  className="btn btn-danger text-xs"
                                  disabled={deleteUserMutation.isPending}
                                >
                                  {deleteUserMutation.isPending ? 'Eliminando...' : 'Eliminar'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Pagination */}
                    {usersData?.paginacion?.paginas && usersData.paginacion.paginas > 1 && (
                      <div className="flex items-center justify-between px-6 py-3 bg-gray-50 border-t border-gray-200">
                        <div className="flex-1 flex justify-between sm:hidden">
                          <button
                            onClick={() => setUsersPage(Math.max(1, usersPage - 1))}
                            disabled={usersPage === 1}
                            className="btn btn-sm btn-secondary disabled:opacity-50"
                          >
                            Anterior
                          </button>
                          <button
                            onClick={() => setUsersPage(Math.min(usersData.paginacion.paginas, usersPage + 1))}
                            disabled={usersPage === (usersData?.paginacion?.paginas || 1)}
                            className="btn btn-sm btn-secondary disabled:opacity-50"
                          >
                            Siguiente
                          </button>
                        </div>
                        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm text-gray-700">
                              Mostrando                               <span className="font-medium">{((usersPage - 1) * 10) + 1}</span> a{' '}
                              <span className="font-medium">
                                {Math.min(usersPage * 10, usersData?.paginacion?.total || 0)}
                              </span>{' '}
                              de <span className="font-medium">{usersData?.paginacion?.total || 0}</span> resultados
                            </p>
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => setUsersPage(Math.max(1, usersPage - 1))}
                              disabled={usersPage === 1}
                              className="btn btn-sm btn-secondary disabled:opacity-50"
                            >
                              Anterior
                            </button>
                            <span className="px-3 py-2 text-sm text-gray-700">
                              Página {usersPage} de {usersData?.paginacion?.paginas || 1}
                            </span>
                            <button
                              onClick={() => setUsersPage(Math.min(usersData?.paginacion?.paginas || 1, usersPage + 1))}
                              disabled={usersPage === (usersData?.paginacion?.paginas || 1)}
                              className="btn btn-sm btn-secondary disabled:opacity-50"
                            >
                              Siguiente
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Error al cargar los usuarios</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="admin-section">
              <div className="admin-section-header">
                <h2 className="admin-section-title">Historial de Transacciones</h2>
                <button className="btn btn-primary">
                  Exportar
                </button>
              </div>

              {/* Filters */}
              <div className="card">
                <div className="admin-filters-grid">
                  <div>
                    <label className="form-label">Tipo de Transacción</label>
                    <select
                      value={transactionsFilter.tipo}
                      onChange={(e) => setTransactionsFilter(prev => ({ ...prev, tipo: e.target.value }))}
                      className="form-input"
                    >
                      <option value="">Todos los tipos</option>
                      <option value="RECARGA">Recarga</option>
                      <option value="COMPRA">Compra</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Documento del Cliente</label>
                    <input
                      type="text"
                      placeholder="Ej: 12345678"
                      value={transactionsFilter.documento}
                      onChange={(e) => setTransactionsFilter(prev => ({ ...prev, documento: e.target.value }))}
                      className="form-input"
                    />
                  </div>
                  <div className="admin-filter-actions">
                    <button
                      onClick={() => setTransactionsFilter({ tipo: '', documento: '' })}
                      className="btn btn-secondary btn-block"
                    >
                      Limpiar Filtros
                    </button>
                  </div>
                </div>
              </div>

              {/* Transactions Table */}
              <div className="card">
                {transactionsLoading ? (
                  <div className="animate-pulse space-y-4">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="h-16 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                ) : transactionsData ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Documento</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valor</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {transactionsData.transacciones.map((transaction) => (
                          <tr key={transaction._id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {formatDate(transaction.fecha)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                transaction.tipo === 'RECARGA' 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {transaction.tipo}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{transaction.documento}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {formatCurrency(transaction.valor)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{transaction.descripcion}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Pagination */}
                    {transactionsData.paginacion.paginas > 1 && (
                      <div className="flex items-center justify-between px-6 py-3 bg-gray-50 border-t border-gray-200">
                        <div className="flex-1 flex justify-between sm:hidden">
                          <button
                            onClick={() => setTransactionsPage(Math.max(1, transactionsPage - 1))}
                            disabled={transactionsPage === 1}
                            className="btn btn-sm btn-secondary disabled:opacity-50"
                          >
                            Anterior
                          </button>
                          <button
                            onClick={() => setTransactionsPage(Math.min(transactionsData.paginacion.paginas, transactionsPage + 1))}
                            disabled={transactionsPage === transactionsData.paginacion.paginas}
                            className="btn btn-sm btn-secondary disabled:opacity-50"
                          >
                            Siguiente
                          </button>
                        </div>
                        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm text-gray-700">
                              Mostrando <span className="font-medium">{((transactionsPage - 1) * 10) + 1}</span> a{' '}
                              <span className="font-medium">
                                {Math.min(transactionsPage * 10, transactionsData.paginacion.total)}
                              </span>{' '}
                              de <span className="font-medium">{transactionsData.paginacion.total}</span> resultados
                            </p>
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => setTransactionsPage(Math.max(1, transactionsPage - 1))}
                              disabled={transactionsPage === 1}
                              className="btn btn-sm btn-secondary disabled:opacity-50"
                            >
                              Anterior
                            </button>
                            <span className="px-3 py-2 text-sm text-gray-700">
                              Página {transactionsPage} de {transactionsData.paginacion.paginas}
                            </span>
                            <button
                              onClick={() => setTransactionsPage(Math.min(transactionsData.paginacion.paginas, transactionsPage + 1))}
                              disabled={transactionsPage === transactionsData.paginacion.paginas}
                              className="btn btn-sm btn-secondary disabled:opacity-50"
                            >
                              Siguiente
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Error al cargar las transacciones</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'monitoring' && (
            <div className="admin-section">
              <h2 className="admin-section-title">Herramientas de Monitoreo</h2>
              
              <div className="admin-monitoring-grid">
                {monitoringLinks.map((link) => (
                  <div key={link.name} className="admin-monitoring-card">
                    <div className="admin-monitoring-content">
                      <div className="admin-monitoring-icon">{link.icon}</div>
                      <div className="admin-monitoring-text">
                        <h3 className="admin-monitoring-title">{link.name}</h3>
                        <p className="admin-monitoring-description">{link.description}</p>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                        >
                          Abrir →
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard