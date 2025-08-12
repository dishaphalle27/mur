import mysql from 'mysql2/promise';

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

const defaultConfig: DatabaseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Disha271003',
  database: process.env.DB_NAME || 'cc_landing'
};

let pool: mysql.Pool | null = null;

export function createDatabaseConnection(): mysql.Pool {
  if (pool) return pool;

  console.log('Creating database connection to:', {
    host: defaultConfig.host,
    port: defaultConfig.port,
    user: defaultConfig.user,
    database: defaultConfig.database
  });

  pool = mysql.createPool({
    ...defaultConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 60000
  });

  return pool;
}

export async function testDatabaseConnection(): Promise<boolean> {
  try {
    const connection = await getDatabasePool().getConnection();
    await connection.ping();
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

export function getDatabasePool(): mysql.Pool {
  if (!pool) {
    pool = createDatabaseConnection();
  }
  return pool;
}
