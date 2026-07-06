// src/database/connection-manager.ts
import mongoose, { Connection } from 'mongoose';
import { config } from '@/config';
import { logger } from '@/infrastructure/logger';

// Simple connection cache
const connections = new Map<string, Connection>();
let mainConnection: Connection | null = null;

// Connection details interface
export interface ConnectionDetails {
  connection: Connection;
  host: string;
  port: number;
  name: string;
}

// Initialize the connection manager
export const initializeConnectionManager = () => {
  mongoose.set('strictQuery', false);
};

// Get main database connection with details
export const getMainConnection = async (): Promise<Connection> => {
  if (mainConnection && mainConnection.readyState === 1) {
    return mainConnection;
  }

  try {
    await mongoose.connect(config.database.uri, {
      dbName: config.database.name,
    });

    mainConnection = mongoose.connection;
    logger.info(`Connected to main database: ${mainConnection.name}`);
    
    return mainConnection;
  } catch (error) {
    logger.error('Failed to connect to main database:', error);
    throw error;
  }
};

// Get subdomain database connection
export const getSubDomainConnection = async (subDomain: string): Promise<Connection> => {
  if (!subDomain?.trim()) {
    throw new Error('Valid sub-domain is required for database connection');
  }

  const normalizedSubDomain = subDomain.trim();
  const dbName = `${config.database.name}_${normalizedSubDomain}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  // Check if we have a valid cached connection
  const cachedConnection = connections.get(dbName);
  if (cachedConnection && cachedConnection.readyState === 1) {
    return cachedConnection;
  }

  try {
    // Create new connection for this subdomain
    const connection = mongoose.createConnection(config.database.uri, {
      dbName,
    });

    // Wait for connection to be established
    await connection.asPromise();

    // Cache the connection
    connections.set(dbName, connection);

    // Set up event handlers
    connection.on('error', (error) => {
      logger.error(`Subdomain database error [${dbName}]:`, error);
      connections.delete(dbName);
    });

    connection.on('disconnected', () => {
      logger.warn(`Subdomain database disconnected [${dbName}]`);
      connections.delete(dbName);
    });

    logger.info(`Connected to subdomain database: ${connection.name}`);

    return connection;
  } catch (error) {
    logger.error(`Failed to connect to subdomain database [${dbName}]:`, error);
    throw error;
  }
};

// NEW: Get connection details (if you need them elsewhere)
export const getConnectionDetails = (connection: Connection): ConnectionDetails => ({
  connection,
  host: connection.host,
  port: connection.port,
  name: connection.name,
});

// Get connection stats
export const getConnectionStats = () => ({
  main: mainConnection ? mainConnection.readyState : 0,
  subDomains: connections.size,
  activeConnections: connections.size + (mainConnection ? 1 : 0),
});

// Clean shutdown
export const shutdownConnectionManager = async (): Promise<void> => {
  try {
    // Close all subdomain connections
    const closePromises = Array.from(connections.values()).map(connection => 
      connection.close().catch(error => 
        logger.warn(`Error closing connection: ${error.message}`)
      )
    );

    // Close main connection if exists
    if (mainConnection) {
      closePromises.push(mainConnection.close().catch(error => 
        logger.warn(`Error closing main connection: ${error.message}`)
      ));
    }

    await Promise.allSettled(closePromises);
    connections.clear();
    mainConnection = null;
    
    logger.info('Database connection manager shutdown complete');
  } catch (error) {
    logger.error('Error during connection shutdown:', error);
    throw error;
  }
};