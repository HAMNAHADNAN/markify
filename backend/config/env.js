const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const defaultClientOrigins = ['http://localhost:8080', 'http://localhost:8081'];
const clientOrigins = (process.env.CLIENT_ORIGIN || defaultClientOrigins.join(','))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientOrigins,
  dbHost: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
  dbPort: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
  dbUser: process.env.DB_USER || process.env.MYSQLUSER || 'root',
  dbPassword: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
  dbName: process.env.DB_NAME || process.env.MYSQLDATABASE || 'classmarker',
  authTokenTtlHours: Number(process.env.AUTH_TOKEN_TTL_HOURS || 24),
  verificationCodeTtlMinutes: Number(process.env.VERIFICATION_CODE_TTL_MINUTES || 15),
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || '',
  smtpSecure: process.env.SMTP_SECURE === 'true',
};

module.exports = { env };
