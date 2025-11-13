const dotenv = require('dotenv');

dotenv.config();

// Mock database pool for when MySQL is not available
const mockPool = {
  query: async (sql, params) => {
    console.log('Mock DB Query:', sql, params);
    return [[], {}];
  },
  getConnection: async () => {
    console.log('Mock DB Connection established');
    return {
      query: async (sql, params) => {
        console.log('Mock DB Query:', sql, params);
        return [[], {}];
      },
      release: () => {
        console.log('Mock DB Connection released');
      }
    };
  }
};

// Try to use MySQL, fallback to mock if not available
let pool;
try {
  const mysql = require('mysql2/promise');
  console.log('Attempting to connect to MySQL with config:', {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ? '[HIDDEN]' : '',
    database: process.env.DB_NAME || 'sombango',
    connectionLimit: 10,
    acquireTimeout: 60000,
    timeout: 60000
  });

  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sombango',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
    // Removed acquireTimeout and connectTimeout as they are not valid pool options
    // These will be set per connection when needed
  });

  // Cache pour tracker les connexions déjà configurées
  const configuredConnections = new WeakSet();

  // Fonction pour configurer les variables de session sur une connexion
  async function configureConnection(connection) {
    // Vérifier si la connexion est déjà configurée
    if (configuredConnections.has(connection)) {
      return;
    }

    try {
      // Set session variables for better performance (augmenté pour éviter ER_OUT_OF_SORTMEMORY)
      await connection.execute('SET SESSION sort_buffer_size = 16777216'); // 16MB (augmenté de 4MB)
      await connection.execute('SET SESSION tmp_table_size = 134217728'); // 128MB (augmenté de 64MB)
      await connection.execute('SET SESSION max_heap_table_size = 134217728'); // 128MB (augmenté de 64MB)
      await connection.execute('SET SESSION read_buffer_size = 262144'); // 256KB
      await connection.execute('SET SESSION join_buffer_size = 262144'); // 256KB
      
      // Marquer la connexion comme configurée
      configuredConnections.add(connection);
    } catch (varError) {
      console.warn('Could not set MySQL session variables:', varError.message);
    }
  }

  // Intercept getConnection to set session variables on each new connection
  const originalGetConnection = pool.getConnection.bind(pool);
  pool.getConnection = async function() {
    const connection = await originalGetConnection();
    await configureConnection(connection);
    return connection;
  };

  // Wrapper pour pool.query() qui garantit que les variables de session sont configurées
  // Cette approche garantit que chaque requête utilise une connexion configurée
  const originalQuery = pool.query.bind(pool);
  pool.query = async function(sql, params) {
    // Obtenir une connexion, la configurer, exécuter la requête, puis la relâcher
    // Cela garantit que les variables de session sont toujours définies
    const connection = await originalGetConnection();
    try {
      await configureConnection(connection);
      // Exécuter la requête avec la connexion configurée
      const result = await connection.query(sql, params);
      return result;
    } finally {
      connection.release();
    }
  };

  // Pré-configurer toutes les connexions du pool au démarrage pour éviter les erreurs
  pool.getConnection()
    .then(async (connection) => {
      console.log('Connected to MySQL database');
      try {
        await configureConnection(connection);
        // Pré-configurer quelques autres connexions du pool
        const connectionLimit = pool.config?.connectionLimit || 10;
        const preConfigCount = Math.min(connectionLimit, 3);
        const preConfigPromises = [];
        for (let i = 0; i < preConfigCount - 1; i++) {
          preConfigPromises.push(
            originalGetConnection().then(async (conn) => {
              await configureConnection(conn);
              conn.release();
            }).catch(() => {})
          );
        }
        await Promise.all(preConfigPromises);
        
        // Verify session variables
        const [vars] = await connection.execute('SHOW SESSION VARIABLES LIKE \'sort_buffer_size\'');
        console.log('MySQL session variables configured:', vars);
      } catch (varError) {
        console.warn('Could not verify MySQL session variables:', varError.message);
      }
      connection.release();
    })
    .catch(error => {
      console.error('Error connecting to MySQL database, using mock:', error.message);
      console.error('Full error details:', error);
      console.error('Error code:', error.code);
      console.error('Error errno:', error.errno);
      pool = mockPool;
    });
} catch (error) {
  console.log('MySQL not available, using mock database');
  pool = mockPool;
}

module.exports = pool;