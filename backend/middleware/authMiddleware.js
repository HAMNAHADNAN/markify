const userRepository = require('../repositories/userRepository');
const { verifyToken } = require('../utils/authToken');
const { AppError } = require('../utils/errors');

async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const [, token] = authHeader.split(' ');

  if (!token) {
    return next(new AppError('Authentication required', 401));
  }

  const payload = verifyToken(token);
  if (!payload) {
    return next(new AppError('Session expired or invalid', 401));
  }

  const user = await userRepository.findById(payload.userId);
  if (!user) {
    return next(new AppError('User no longer exists', 401));
  }

  req.user = user;
  req.session = { id: payload.userId };
  next();
}

function requireRole(role) {
  return (req, _res, next) => {
    if (!req.user || req.user.role !== role) {
      return next(new AppError('You are not allowed to access this resource', 403));
    }

    next();
  };
}

module.exports = { requireAuth, requireRole };
