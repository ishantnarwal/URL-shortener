const crypto = require('crypto');

const ALPHANUM = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Generate a random alphanumeric short code (default 7 characters).
 */
function generateShortCode(length = 7) {
  let code = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    code += ALPHANUM[bytes[i] % ALPHANUM.length];
  }
  return code;
}

module.exports = generateShortCode;
