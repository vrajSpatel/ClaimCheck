const { Router } = require('express');
const { z } = require('zod');
const db = require('../db');
const { HttpError } = require('../errors');
const { ruleTypes } = require('../rules');

const router = Router();

const ruleSchema = z.object({
  name: z.string().trim().min(1, 'Give the rule a name').max(60),
  severity: z.enum(['WARN', 'BLOCK']),
  enabled: z.boolean(),
});

function parseParams(type, params) {
  const result = ruleTypes[type].params.safeParse(params);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  throw new HttpError(400, [issue.path.join('.'), issue.message].filter(Boolean).join(': '));
}

async function checkNameIsFree(name, id) {
  const existing = await db.rule.findUnique({ where: { name } });
  if (existing && existing.id !== id) throw new HttpError(409, 'A rule with this name exists');
}

router.get('/', async (req, res) => {
  const rules = await db.rule.findMany({ orderBy: { id: 'asc' } });
  const types = Object.values(ruleTypes).map(({ type, example }) => ({ type, example }));
  res.json({ rules, types });
});

router.post('/', async (req, res) => {
  const { type } = req.body;
  if (!Object.hasOwn(ruleTypes, type)) throw new HttpError(400, 'Choose a rule type');
  const data = { ...ruleSchema.parse(req.body), type, params: parseParams(type, req.body.params) };
  await checkNameIsFree(data.name);
  res.status(201).json(await db.rule.create({ data }));
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const rule = Number.isInteger(id) && (await db.rule.findUnique({ where: { id } }));
  if (!rule) throw new HttpError(404, 'Rule not found');

  const data = { ...ruleSchema.parse(req.body), params: parseParams(rule.type, req.body.params) };
  await checkNameIsFree(data.name, id);
  res.json(await db.rule.update({ where: { id }, data }));
});

module.exports = router;
