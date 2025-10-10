# Sistema de Billetera Virtual ePayco

## Resumen

Sistema de billetera virtual desarrollado como parte del proceso de evaluación técnica para ePayco. Implementa una arquitectura de microservicios robusta y escalable que permite operaciones financieras seguras con validación de transacciones en tiempo real, gestión de sesiones con tokens de seguridad y monitoreo integral del sistema.

## Arquitectura del Sistema

### Diagrama de Arquitectura General

```mermaid
graph TB
    subgraph "Client Layer"
        USER["👤 Usuario"]
        BROWSER["🌐 Navegador Web"]
    end
    
    subgraph "Frontend Layer"
        FE["⚛️ React SPA<br/>Puerto 3002<br/>TypeScript + Vite"]
    end
    
    subgraph "API Gateway Layer"
        GW["🚪 Client API Service<br/>Puerto 3001<br/>NestJS + TypeScript"]
    end
    
    subgraph "Business Logic Layer"
        DB["💼 Database Service<br/>Puerto 3000<br/>NestJS + Mongoose"]
    end
    
    subgraph "Data Layer"
        MONGO[("🗄️ MongoDB<br/>Puerto 27017<br/>Replica Set")]
    end
    
    subgraph "External Services"
        EMAIL["📧 SMTP Server<br/>Nodemailer"]
    end
    
    subgraph "Monitoring Stack"
        PROM["📊 Prometheus<br/>Puerto 9090"]
        GRAF["📈 Grafana<br/>Puerto 3003"]
        LOKI["📋 Loki<br/>Puerto 3100"]
    end
    
    USER --> BROWSER
    BROWSER --> FE
    FE -->|"HTTPS/REST API"| GW
    GW -->|"Internal API"| DB
    DB -->|"Mongoose ORM"| MONGO
    DB -->|"SMTP"| EMAIL
    DB -->|"Metrics"| PROM
    GW -->|"Metrics"| PROM
    DB -->|"Logs"| LOKI
    GW -->|"Logs"| LOKI
    PROM -->|"Data Source"| GRAF
    LOKI -->|"Log Data"| GRAF
```

### Patrones de Diseño Implementados

- **API Gateway Pattern**: Separación de responsabilidades entre capa de presentación y lógica de negocio
- **Repository Pattern**: Abstracción de acceso a datos mediante Mongoose ORM
- **DTO Pattern**: Transferencia de datos tipada entre capas
- **Interceptor Pattern**: Procesamiento transversal de requests/responses
- **Factory Pattern**: Creación de objetos complejos (tokens, respuestas)

## Stack Tecnológico

### Backend
- **Framework**: NestJS 10.x con TypeScript 5.x
- **Base de Datos**: MongoDB 7.x con Mongoose ORM
- **Validación**: class-validator + class-transformer
- **Email**: Nodemailer con SMTP
- **Testing**: Jest + Supertest
- **Documentación**: Swagger/OpenAPI

### Frontend
- **Framework**: React 18.x con TypeScript
- **Estado**: TanStack Query (React Query)
- **Routing**: React Router v6
- **UI**: CSS Custom Properties + Componentes reutilizables
- **Build**: Vite + ESLint + Prettier

### DevOps & Infraestructura
- **Contenedorización**: Docker + Docker Compose
- **Secrets Management**: Docker Secrets
- **Monitoreo**: Prometheus + Grafana + Loki
- **Health Checks**: Endpoints de salud personalizados

## Arquitectura de Microservicios

### Servicio de Base de Datos (Database Service)

**Responsabilidades:**
- Gestión de entidades de dominio (Clientes, Transacciones, Sesiones)
- Validaciones de negocio y reglas financieras
- Generación y validación de tokens de seguridad
- Envío de notificaciones por email
- Auditoría y trazabilidad de transacciones

**Endpoints Principales:**
```
POST   /api/registrocliente     # Registro de clientes
POST   /api/billetera/recarga   # Recarga de saldo
POST   /api/billetera/compra    # Iniciar proceso de compra
POST   /api/billetera/confirmar-compra  # Confirmar compra con token
GET    /api/billetera/saldo     # Consultar saldo
GET    /api/health              # Health check
```

### Servicio Gateway (Client API Service)

**Responsabilidades:**
- Validación de requests HTTP
- Formateo estandarizado de respuestas
- Rate limiting y control de tráfico
- Proxy transparente hacia servicios internos
- Logging de requests/responses

**Características:**
- Interceptores de respuesta personalizados
- Filtros de excepción globales
- Validación de DTOs con class-validator
- Respuestas estandarizadas con códigos de error

## Modelo de Datos

### Entidad Cliente
```typescript
interface Cliente {
  _id: ObjectId
  documento: string        // Único, indexado
  nombres: string
  email: string           // Único, indexado
  telefono: string        // Único, indexado
  saldo: number           // Saldo actual en centavos
  fechaCreacion: Date
  fechaActualizacion: Date
}
```

### Entidad Transacción
```typescript
interface Transaccion {
  _id: ObjectId
  clienteId: ObjectId     // Referencia a Cliente
  tipo: 'RECARGA' | 'COMPRA'
  valor: number           // Valor en centavos
  descripcion?: string
  fecha: Date
  saldoAnterior: number
  saldoPosterior: number
  sesionId?: ObjectId     // Para transacciones de compra
}
```

### Entidad Sesión
```typescript
interface Sesion {
  _id: ObjectId
  clienteId: ObjectId
  valor: number
  descripcion: string
  token: string           // Token de 6 dígitos
  expiracion: Date        // TTL de 10 minutos
  estado: 'PENDIENTE' | 'CONFIRMADA' | 'EXPIRADA'
  fechaCreacion: Date
}
```

## Flujo de Transacciones

### Diagrama de Flujo de Compra

```mermaid
sequenceDiagram
    participant C as Cliente
    participant FE as Frontend
    participant GW as Gateway API
    participant DB as Database Service
    participant EMAIL as Email Service
    participant MONGO as MongoDB
    
    Note over C,MONGO: Proceso de Compra - Fase 1: Iniciar Compra
    
    C->>+FE: Iniciar compra
    FE->>+GW: POST /api/billetera/compra
    Note right of GW: Validación de DTOs y Rate Limiting
    GW->>+DB: Validar datos + Proxy
    Note right of DB: Validación de negocio y reglas financieras
    
    DB->>+MONGO: Verificar saldo suficiente
    MONGO-->>-DB: Saldo disponible
    
    DB->>+MONGO: Crear sesión con token
    Note right of MONGO: TTL: 10 minutos, Token: 6 dígitos
    MONGO-->>-DB: Sesión creada
    
    DB->>+EMAIL: Enviar token por email
    Note right of EMAIL: SMTP con template personalizado
    EMAIL-->>-DB: Email enviado
    
    DB->>+MONGO: Registrar transacción pendiente
    MONGO-->>-DB: Transacción registrada
    
    DB-->>-GW: Respuesta con ID de sesión
    GW-->>-FE: Respuesta estandarizada
    FE-->>-C: Mostrar formulario de confirmación
    
    Note over C,MONGO: Proceso de Compra - Fase 2: Confirmar Compra
    
    C->>+FE: Ingresar token
    FE->>+GW: POST /api/billetera/confirmar-compra
    Note right of GW: Validación de token y formato
    GW->>+DB: Validar token + Proxy
    
    DB->>+MONGO: Verificar token válido
    Note right of MONGO: Verificar expiración y estado
    MONGO-->>-DB: Token válido
    
    DB->>+MONGO: Actualizar saldo del cliente
    Note right of MONGO: Transacción atómica ACID
    MONGO-->>-DB: Saldo actualizado
    
    DB->>+MONGO: Marcar sesión como confirmada
    MONGO-->>-DB: Sesión confirmada
    
    DB->>+MONGO: Registrar transacción completada
    Note right of MONGO: Auditoría completa y trazabilidad
    MONGO-->>-DB: Transacción completada
    
    DB-->>-GW: Respuesta de éxito
    GW-->>-FE: Respuesta estandarizada
    FE-->>-C: Mostrar confirmación de compra
    
    Note over C,MONGO: Compra completada exitosamente
```

## Seguridad y Validaciones

### Medidas de Seguridad Implementadas

1. **Validación de Datos**
   - DTOs con validaciones estrictas usando class-validator
   - Sanitización de inputs para prevenir inyecciones
   - Validación de tipos y formatos en tiempo de ejecución

2. **Gestión de Secretos**
   - Docker Secrets para credenciales sensibles
   - Variables de entorno para configuración
   - Separación de secretos por ambiente

3. **Tokens de Seguridad**
   - Tokens de 6 dígitos con TTL de 10 minutos
   - Generación criptográficamente segura
   - Validación de expiración en cada request

4. **Auditoría y Logging**
   - Logs estructurados en formato JSON
   - Trazabilidad completa de transacciones
   - Health checks para monitoreo de servicios

## Testing Strategy

### Cobertura de Pruebas

```bash
# Estructura de testing
test/
├── unit/                    # Pruebas unitarias (80%+ cobertura)
│   ├── controllers/         # Tests de controladores
│   ├── services/           # Tests de servicios
│   └── schemas/            # Tests de validaciones
├── integration/            # Pruebas de integración
│   ├── api/               # Tests de endpoints
│   └── database/          # Tests de base de datos
└── e2e/                   # Pruebas end-to-end
    └── workflows/         # Flujos completos de usuario
```

### Métricas de Calidad
- **Pruebas unitarias**: 100% de servicios críticos
- **Pruebas de integración**: Todos los endpoints
- **Pruebas E2E**: Flujos principales de usuario

## Monitoreo y Observabilidad

### Stack de Monitoreo

```mermaid
graph TB
    subgraph "Application Layer"
        APP1["💼 Database Service<br/>Puerto 3000"]
        APP2["🚪 Gateway Service<br/>Puerto 3001"]
        APP3["⚛️ Frontend<br/>Puerto 3002"]
    end
    
    subgraph "Data Collection"
        PROM["📊 Prometheus<br/>Puerto 9090<br/>Metrics Collection"]
        LOKI["📋 Loki<br/>Puerto 3100<br/>Log Aggregation"]
    end
    
    subgraph "Visualization & Alerting"
        GRAF["📈 Grafana<br/>Puerto 3003<br/>Dashboards & Visualization"]
        ALERT["🚨 AlertManager<br/>Puerto 9093<br/>Alert Processing"]
    end
    
    subgraph "Monitoring Targets"
        HEALTH["💚 Health Checks<br/>Endpoints /health"]
        METRICS["📈 Business Metrics<br/>Transacciones, Saldos"]
        LOGS["📝 Structured Logs<br/>JSON Format"]
    end
    
    APP1 -->|"Health Checks"| PROM
    APP2 -->|"Request Metrics"| PROM
    APP1 -->|"Application Logs"| LOKI
    APP2 -->|"API Logs"| LOKI
    
    APP1 --> HEALTH
    APP2 --> HEALTH
    APP1 --> METRICS
    APP2 --> METRICS
    APP1 --> LOGS
    APP2 --> LOGS
    
    PROM -->|"Metrics Data"| GRAF
    LOKI -->|"Log Data"| GRAF
    PROM -->|"Alert Rules"| ALERT
    
    ALERT -->|"Notifications"| GRAF
```

### Métricas Clave
- **Performance**: Latencia de requests, throughput
- **Business**: Transacciones por minuto, saldo total
- **Infrastructure**: CPU, memoria, conexiones DB
- **Errors**: Rate de errores, tipos de excepciones

## Instalación y Despliegue

### Requisitos del Sistema

| Componente | Mínimo | Recomendado |
|------------|--------|-------------|
| RAM | 4GB | 8GB |
| CPU | 2 cores | 4 cores |
| Disco | 10GB | 20GB |
| Docker | 20.10+ | 24.0+ |
| Docker Compose | 2.0+ | 2.20+ |

### Instalación Automática

```bash
# Clonar repositorio
git clone https://github.com/mauriciotamez/epayco-test.git
cd epayco-test

# Ejecutar setup automático
chmod +x scripts/setup.sh
./scripts/setup.sh
```

El script de setup automatiza:
- Verificación de dependencias
- Generación de secretos seguros
- Configuración de variables de entorno
- Construcción de imágenes Docker
- Inicialización de MongoDB replica set
- Verificación de salud de servicios

### Verificación Post-Instalación

```bash
# Estado de servicios
docker-compose ps

# Health checks
curl http://localhost:3000/health
curl http://localhost:3001/health

# Logs en tiempo real
docker-compose logs -f

# Métricas de Prometheus
curl http://localhost:9090/metrics
```

## API Documentation

### Formato de Respuesta Estándar

Todas las respuestas siguen el formato:

```typescript
interface ApiResponse<T> {
  exito: boolean
  mensaje: string
  codigo: string
  datos: T | null
  fechaHora: string
  errores: string[] | null
}
```

### Endpoints Principales

#### Registro de Cliente
```http
POST /api/registrocliente
Content-Type: application/json

{
  "documento": "12345678",
  "nombres": "Juan Pérez",
  "email": "juan@ejemplo.com",
  "telefono": "3001234567"
}
```

#### Recarga de Billetera
```http
POST /api/billetera/recarga
Content-Type: application/json

{
  "documento": "12345678",
  "telefono": "3001234567",
  "valor": 50000
}
```

#### Proceso de Compra
```http
# 1. Iniciar compra
POST /api/billetera/compra
{
  "documento": "12345678",
  "telefono": "3001234567",
  "valor": 25000,
  "descripcion": "Compra en tienda online"
}

# 2. Confirmar compra
POST /api/billetera/confirmar-compra
{
  "idSesion": "uuid-de-sesion",
  "token": "123456"
}
```

## Desarrollo y Contribución

### Estructura del Proyecto

```
epayco-test/
├── client-api-service/          # Gateway API (Puerto 3001)
│   ├── src/
│   │   ├── modules/
│   │   │   ├── billetera/      # Módulo de billetera
│   │   │   └── clientes/       # Módulo de clientes
│   │   ├── common/             # Utilidades compartidas
│   │   └── config/             # Configuraciones
│   └── test/                   # Suite de pruebas
├── database-service/            # Database API (Puerto 3000)
│   ├── src/
│   │   ├── modules/
│   │   │   ├── billetera/      # Lógica de negocio
│   │   │   ├── clientes/       # Gestión de clientes
│   │   │   └── email/          # Servicio de email
│   │   └── schemas/            # Modelos de datos
│   └── test/                   # Suite de pruebas
├── frontend/                    # React SPA (Puerto 3002)
│   ├── src/
│   │   ├── components/         # Componentes reutilizables
│   │   ├── pages/             # Páginas de la aplicación
│   │   ├── hooks/             # Custom hooks
│   │   └── lib/               # Utilidades y API client
│   └── public/                # Assets estáticos
├── monitoring/                 # Stack de monitoreo
│   ├── prometheus/            # Configuración Prometheus
│   ├── grafana/               # Dashboards y provisioning
│   └── loki/                  # Configuración de logs
├── scripts/                   # Scripts de automatización
├── secrets/                   # Secretos (no versionados)
└── docker-compose.yml         # Orquestación de servicios
```

### Comandos de Desarrollo

```bash
# Desarrollo local
npm run start:dev              # Servicios individuales
docker-compose up --build      # Stack completo

# Testing
npm run test                   # Pruebas unitarias
npm run test:integration       # Pruebas de integración
npm run test:e2e              # Pruebas end-to-end
npm run test:coverage         # Cobertura de código

# Linting y formateo
npm run lint                  # ESLint
npm run format                # Prettier
npm run lint:fix              # Auto-fix de linting

# Build y deployment
docker-compose build          # Construir imágenes
docker-compose up -d          # Desplegar servicios
docker-compose down           # Parar servicios
```

## Consideraciones de Producción

### Escalabilidad
- **Horizontal**: Servicios stateless permiten escalado horizontal
- **Vertical**: Optimización de queries MongoDB con índices
- **Caching**: Implementación de Redis para sesiones (futuro)

### Disponibilidad
- **Health Checks**: Monitoreo continuo de servicios
- **Circuit Breaker**: Patrón implementado en gateway
- **Graceful Shutdown**: Manejo elegante de cierre de servicios

### Seguridad
- **HTTPS**: Certificados SSL/TLS en producción
- **Rate Limiting**: Control de tráfico por IP/usuario
- **Input Validation**: Sanitización estricta de datos
- **Audit Logging**: Trazabilidad completa de operaciones

## Roadmap y Mejoras Futuras

### Corto Plazo
- [ ] Implementación de Redis para cache de sesiones
- [ ] Métricas de negocio en Grafana
- [ ] Tests de carga con K6
- [ ] CI/CD pipeline con GitHub Actions

### Mediano Plazo
- [ ] API versioning
- [ ] Implementación de WebSockets para notificaciones

### Largo Plazo
- [ ] Migración a Kubernetes
- [ ] Microservicios adicionales (notificaciones, reportes)
- [ ] Integración con sistemas de pago externos

## Conclusión

Este sistema demuestra competencias técnicas en:

- **Arquitectura de Microservicios**: Separación clara de responsabilidades
- **TypeScript/Node.js**: Desarrollo robusto y tipado
- **MongoDB**: Modelado de datos y optimización de queries
- **Docker**: Contenedorización y orquestación
- **Testing**: Estrategia integral de pruebas
- **Monitoreo**: Observabilidad completa del sistema
- **DevOps**: Automatización y despliegue


---

**Desarrollado para ePayco como parte del proceso de evaluación técnica**
