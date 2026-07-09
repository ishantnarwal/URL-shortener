const crypto = require('crypto');

/**
 * Hash the visitor IP for privacy-friendly deduplication in analytics.
 * We never store raw IP addresses in the database.
 */
function hashIp(ip, secret) {
  const value = ip || 'unknown';
  return crypto.createHmac('sha256', secret || 'fallback-secret').update(value).digest('hex');
}

module.exports = hashIp;
