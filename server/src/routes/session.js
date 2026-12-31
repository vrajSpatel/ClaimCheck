const bcrypt = require('bcryptjs');
const { Router } = require('express');
const { z } = require('zod');
const db = require('../db');
const { signToken, requireUser } = require('../auth');
const { HttpError } = require('../errors');

const router = Router();

const publicUser = ({ id, name, email, role, office }) => ({ id, name, email, role, office });

const loginSchema = z.object({
  email: z.string('Enter your email'),
  password: z.string('Enter your password'),
});

router.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong email or password');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireUser, (req, res) => res.json(publicUser(req.user)));

router.get('/categories', requireUser, async (req, res) => {
  res.json(await db.category.findMany({ orderBy: { name: 'asc' } }));
});

module.exports = router;
