const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const DEV_SECRET = 'dev-only-secret-change-in-production';
// Anyone who knows the development secret can forge an administrator login and decrypt uploaded documents, so a production start without real secrets is refused.
if (process.env.NODE_ENV === 'production') {
  const weak = (v) => !v || v === DEV_SECRET || String(v).length < 16;
  if (weak(process.env.JWT_SECRET)) throw new Error('JWT_SECRET must be set to a random value of at least 16 characters when NODE_ENV=production');
  if (weak(process.env.DOC_KEY)) throw new Error('DOC_KEY must be set to a random value of at least 16 characters when NODE_ENV=production');
} else if (!process.env.JWT_SECRET && process.env.NODE_ENV !== 'test') {
  console.warn('[security] JWT_SECRET is not set: using the built-in development secret. Set JWT_SECRET (and DOC_KEY) before any real use.');
}
const jwtSecret = process.env.JWT_SECRET || DEV_SECRET;

module.exports = {
  port: Number(process.env.PORT || 3000),
  jwtSecret,
  dbPath: process.env.DB_PATH || path.join(root, 'data', 'fsm.db'),
  uploadDir: process.env.UPLOAD_DIR || path.join(root, 'data', 'uploads'),
  backupDir: process.env.BACKUP_DIR || path.join(root, 'data', 'backups'),
  // 32-byte key for AES-256-GCM encryption of uploaded personal documents (NFR-SEC-04)
  docKey: crypto.createHash('sha256').update(process.env.DOC_KEY || jwtSecret).digest(),
  // NFR-SEC-03: staff sessions end after 15 minutes of inactivity; account locks after 5 failed logins for 15 minutes
  staffSessionMinutes: Number(process.env.STAFF_SESSION_MINUTES || 15),
  customerSessionHours: Number(process.env.CUSTOMER_SESSION_HOURS || 8),
  publicPostLimit: Number(process.env.PUBLIC_POST_LIMIT || 20),
  maxFailedLogins: 5,
  lockMinutes: 15,
  frontendDir: process.env.FRONTEND_DIR || path.join(root, '..', 'frontend', 'dist'),
  tlsKey: process.env.TLS_KEY || '',
  tlsCert: process.env.TLS_CERT || '',
};
