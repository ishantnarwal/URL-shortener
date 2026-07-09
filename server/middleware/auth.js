/**
 * Middleware that protects routes requiring a logged-in user.
 * express-session stores userId on req.session after login.
 */
function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  next();
}

module.exports = { requireAuth };
