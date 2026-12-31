const jwt = require('jsonwebtoken');
const db = require('./db');
const { HttpError } = require('./errors');

const signToken = (user) =>
  jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, { expiresIn: '8h' });

async function requireUser(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Please sign in');
  }
  req.user = await db.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!req.user) throw new HttpError(401, 'Please sign in');
  next();
}

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, "You don't have access to this");
  next();
};

module.exports = { signToken, requireUser, requireRole };
