const fs = require('fs/promises');
const path = require('path');
const mysql = require('mysql2/promise');

const db = require('./db');
const { env } = require('./env');

async function initializeDatabase() {
  const schemaPath = path.resolve(__dirname, '..', 'sql', 'schema.sql');
  const schema = await fs.readFile(schemaPath, 'utf8');

  const adminConnection = await mysql.createConnection({
    host: env.dbHost,
    port: env.dbPort,
    user: env.dbUser,
    password: env.dbPassword,
  });

  await adminConnection.query(`CREATE DATABASE IF NOT EXISTS \`${env.dbName}\``);
  await adminConnection.end();

  await db.pool.query(schema);
  console.log('Database schema ready');
}

module.exports = { initializeDatabase };
