const sql = require('mssql');
require('dotenv').config();

// Debug: Environment variables check karo
console.log('🔍 Checking environment variables...');
console.log('DB_SERVER:', process.env.DB_SERVER);
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_PORT:', process.env.DB_PORT);

// SQL Server configuration
const config = {
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_NAME || 'test_database',
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
    trustedConnection: true, // Windows Authentication
    useUTC: false,
    instanceName: '' // Agar named instance hai (e.g., 'SQLEXPRESS')
  },
  connectionTimeout: 30000,
  requestTimeout: 30000,
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

// Authentication setup
// Agar SQL Server Authentication use kar rahe ho:
if (process.env.DB_USER && process.env.DB_PASSWORD) {
  console.log('🔐 Using SQL Server Authentication');
  config.user = process.env.DB_USER;
  config.password = process.env.DB_PASSWORD;
} else {
  // Windows Authentication (Trusted Connection)
  console.log('🔐 Using Windows Authentication (Trusted Connection)');
  config.options.trustedConnection = true;
}

console.log('📝 Final config:', { 
  server: config.server, 
  database: config.database, 
  trustedConnection: config.options.trustedConnection 
});

// Connection pool
const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('✅ SQL Server connected successfully!');
    return pool;
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  });

module.exports = {
  sql,
  poolPromise
};