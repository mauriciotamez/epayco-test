print('Initializing ePayco Wallet Database...');

let appPassword;
try {
  const fs = require('fs');
  appPassword = fs.readFileSync('/run/secrets/mongodb_app_password', 'utf8').trim();
  print('✅ Successfully loaded app password from Docker secret');
} catch (e) {
  print('❌ Error reading app password from secret file:', e.message);
  print('Make sure the mongodb_app_password secret is properly mounted');
  throw new Error('Failed to load app password from secret file');
}

if (!appPassword || appPassword.length < 10) {
  throw new Error('App password is empty or too short');
}

print('✅ Using app password:', appPassword.substring(0, 8) + '...');

print('Switching to epayco_wallet database...');
db = db.getSiblingDB('epayco_wallet');

print('Creating application user in epayco_wallet database...');
print('Using password:', appPassword.substring(0, 8) + '...');
db.createUser({
  user: 'epayco_app',
  pwd: appPassword,
  roles: [
    {
      role: 'readWrite',
      db: 'epayco_wallet'
    }
  ]
});

print('Creating readonly user for reports...');
const readonlyPassword = appPassword.substring(0, 16) + '_readonly_' + appPassword.substring(16, 32);
db.createUser({
  user: 'epayco_readonly',
  pwd: readonlyPassword,
  roles: [
    {
      role: 'read',
      db: 'epayco_wallet'
    }
  ]
});

print('Creating collections with validation...');
db.createCollection('clients', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['documento', 'nombres', 'email', 'telefono', 'saldo'],
      properties: {
        documento: {
          bsonType: 'string',
          pattern: '^[0-9A-Z]{6,15}$',
          description: 'Documento debe ser alfanumérico 6-15 caracteres'
        },
        nombres: {
          bsonType: 'string',
          minLength: 2,
          maxLength: 100,
          description: 'Nombres requerido 2-100 caracteres'
        },
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
          description: 'Email debe tener formato válido'
        },
        telefono: {
          bsonType: 'string',
          pattern: '^[0-9+()\\-\\s]{7,15}$',
          description: 'Teléfono formato válido'
        },
        saldo: {
          bsonType: 'number',
          minimum: 0,
          maximum: 999999999.99,
          description: 'Saldo debe ser positivo y menor a 1B'
        },
        fechaCreacion: {
          bsonType: 'date',
          description: 'Fecha de creación requerida'
        },
        fechaActualizacion: {
          bsonType: 'date',
          description: 'Fecha de actualización requerida'
        },
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});

db.createCollection('transactions', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['clienteId', 'documento', 'tipo', 'valor', 'estado', 'saldoAnterior', 'saldoNuevo', 'fechaCreacion'],
      properties: {
        clienteId: { bsonType: 'objectId' },
        documento: { 
          bsonType: 'string', 
          pattern: '^[0-9A-Z]{6,15}$' 
        },
        tipo: { 
          enum: ['RECARGA', 'COMPRA'] 
        },
        valor: { 
          bsonType: 'number', 
          minimum: 1000,
          maximum: 10000000
        },
        estado: { 
          enum: ['PENDIENTE', 'COMPLETADA', 'FALLIDA'] 
        },
        saldoAnterior: { 
          bsonType: 'number', 
          minimum: 0 
        },
        saldoNuevo: { 
          bsonType: 'number', 
          minimum: 0 
        },
        descripcion: {
          bsonType: 'string',
          maxLength: 500
        },
        idSesion: {
          bsonType: 'string'
        },
        tokenConfirmacion: {
          bsonType: 'string',
          pattern: '^[0-9]{6}$'
        }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});

// 3. Sessions Collection with validation
db.createCollection('sessions', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['idSesion', 'clienteId', 'documento', 'valor', 'descripcion', 'tokenConfirmacion', 'estado', 'fechaCreacion', 'fechaExpiracion'],
      properties: {
        idSesion: {
          bsonType: 'string'
        },
        clienteId: { 
          bsonType: 'objectId' 
        },
        documento: { 
          bsonType: 'string', 
          pattern: '^[0-9A-Z]{6,15}$' 
        },
        valor: { 
          bsonType: 'number', 
          minimum: 1000,
          maximum: 10000000 
        },
        descripcion: {
          bsonType: 'string',
          maxLength: 500
        },
        tokenConfirmacion: {
          bsonType: 'string',
          pattern: '^[0-9]{6}$'
        },
        estado: { 
          enum: ['ACTIVA', 'CONFIRMADA', 'EXPIRADA'] 
        },
        intentosConfirmacion: {
          bsonType: 'number',
          minimum: 0,
          maximum: 3
        }
      }
    }
  },
  validationLevel: 'strict',
  validationAction: 'error'
});

print('Creating optimized indexes...');
db.clients.createIndex({ "documento": 1 }, { unique: true, name: "idx_documento_unique" });
db.clients.createIndex({ "email": 1 }, { unique: true, name: "idx_email_unique" });
db.clients.createIndex({ "documento": 1, "telefono": 1 }, { name: "idx_auth_lookup" });

db.clients.createIndex(
  { "email": 1 },
  {
    name: "idx_email_active",
    partialFilterExpression: { "saldo": { $gt: 0 } }
  }
);

db.clients.createIndex(
  { "nombres": "text" },
  {
    name: "idx_nombres_search",
    weights: { "nombres": 10 }
  }
);

db.transactions.createIndex({ "clienteId": 1 }, { name: "idx_client_transactions" });
db.transactions.createIndex({ "documento": 1 }, { name: "idx_document_transactions" });
db.transactions.createIndex({ "idSesion": 1 }, { name: "idx_session_transactions" });
db.transactions.createIndex({ "tokenConfirmacion": 1 }, { name: "idx_token_lookup" });
db.transactions.createIndex({ "fechaCreacion": -1 }, { name: "idx_creation_date" });

db.transactions.createIndex(
  { "clienteId": 1, "fechaCreacion": -1 },
  { name: "idx_client_timeline" }
);

db.transactions.createIndex(
  { "documento": 1, "tipo": 1, "fechaCreacion": -1 },
  { name: "idx_document_type_date" }
);

db.transactions.createIndex(
  { "estado": 1, "tipo": 1, "fechaCreacion": -1 },
  { name: "idx_reports" }
);

db.transactions.createIndex(
  { "tokenExpira": 1 },
  { expireAfterSeconds: 0, name: "idx_token_expiration" }
);

db.sessions.createIndex({ "idSesion": 1 }, { unique: true, name: "idx_session_id_unique" });
db.sessions.createIndex({ "clienteId": 1 }, { name: "idx_client_sessions" });
db.sessions.createIndex({ "tokenConfirmacion": 1 }, { name: "idx_token_validation" });

db.sessions.createIndex(
  { "fechaExpiracion": 1 },
  { expireAfterSeconds: 0, name: "idx_session_expiration" }
);

db.sessions.createIndex(
  { "documento": 1, "estado": 1, "fechaCreacion": -1 },
  { name: "idx_document_active_sessions" }
);

print('Inserting sample data for testing...');
try {
  db.clients.insertOne({
    documento: "12345678",
    nombres: "Usuario de Prueba",
    email: "test@epayco.com",
    telefono: "3001234567",
    saldo: 0,
    fechaCreacion: new Date(),
    fechaActualizacion: new Date()
  });
  print('✅ Sample client created');
} catch (e) {
  print('ℹ️  Sample client already exists or validation failed');
}

print('Verifying database setup...');
print('Collections created:', db.getCollectionNames());

print('Clients indexes:', db.clients.getIndexes().length);
print('Transactions indexes:', db.transactions.getIndexes().length);
print('Sessions indexes:', db.sessions.getIndexes().length);

print('✅ ePayco Wallet Database initialization completed successfully!');
print('Database is ready for the application');

print('');
print('Connection Information:');
print('   Database: epayco_wallet');
print('   Application User: epayco_app');
print('   Readonly User: epayco_readonly');
print('   Collections: clients, transactions, sessions');
print('');
