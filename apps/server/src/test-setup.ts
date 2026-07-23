// Test-Setup für wirtschaft-server
// Setzt DATABASE_URL + REDIS_URL Defaults falls nicht via env gesetzt

process.env.DATABASE_URL ??= 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
process.env.REDIS_URL ??= 'redis://192.168.1.154:6379';
process.env.NODE_ENV = 'test';  // Force test-mode (auch wenn .env NODE_ENV=development setzt)
process.env.JWT_SECRET ??= 'test-jwt-secret-must-be-at-least-32-chars-long-xx';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-must-be-at-least-32-chars-xx';
process.env.ENCRYPTION_KEY ??= 'test-encryption-key-must-be-32-bytes-long-xx';
