const { Router } = require('express');
const { z } = require('zod');
const db = require('../db');
const { today } = require('../dates');
const { HttpError } = require('../errors');
const { sumCents } = require('../money');
const { checkClaim, saveFlags } = require('../policy');
const { upload, receiptPath, deleteReceipt } = require('../receipts');
const { allowedActions, canEdit, moveClaim, nextState } = require('../workflow');

const router = Router();

const person = { select: { id: true, name: true } };

const claimDetails = {
  owner: {
    select: { id: true, name: true, office: true, managerId: true, manager: person, department: true },
  },
  expenses: {
    include: { category: true, flags: { where: { resolved: false }, include: { rule: true } } },
    orderBy: [{ date: 'asc' }, { id: 'asc' }],
  },
  auditLogs: { include: { actor: person }, orderBy: { id: 'asc' } },
};

const titleSchema = z.object({ title: z.string().trim().min(1, 'Give the claim a title').max(100) });

const expenseSchema = z.object({
  categoryId: z.number().int(),
  date: z.iso.date('Enter a valid date').transform((date) => new Date(date)),
  amountCents: z
    .number()
    .int()
    .positive('Enter an amount above zero')
    .max(10_000_000, 'Amount is too large'),
  vendor: z.string().trim().min(1, 'Enter who you paid').max(100),
  reason: z.string().trim().max(300).nullish(),
  city: z.enum(['HALIFAX', 'TORONTO']).nullish(),
  nights: z.number().int().positive().max(60).nullish(),
  km: z.number().positive().max(10_000).nullish(),
});

async function parseExpense(body) {
  const expense = expenseSchema.parse(body);
  const category = await db.category.findUnique({ where: { id: expense.categoryId } });

  if (!category) throw new HttpError(400, 'Choose a category');
  if (expense.date > today()) throw new HttpError(400, "The date can't be in the future");
  if (category.code === 'HOTEL' && !(expense.city && expense.nights)) {
    throw new HttpError(400, 'Enter the city and number of nights');
  }
  if (category.code === 'MILEAGE' && !expense.km) {
    throw new HttpError(400, 'Enter the distance in km');
  }
  return expense;
}

function canView(user, claim) {
  if (claim.ownerId === user.id) return true;
  if (claim.state === 'DRAFT') return false;
  return ['FINANCE', 'ADMIN'].includes(user.role) || claim.owner.managerId === user.id;
}

async function loadClaim(req, res, next) {
  const id = Number(req.params.id);
  const claim =
    Number.isInteger(id) &&
    (await db.claim.findUnique({ where: { id }, include: claimDetails }));
  if (!claim || !canView(req.user, claim)) throw new HttpError(404, 'Claim not found');
  req.claim = claim;
  next();
}

function requireEditable(req, res, next) {
  if (!canEdit(req.user, req.claim)) throw new HttpError(403, "This claim can't be edited");
  next();
}

function loadExpense(req, res, next) {
  req.expense = req.claim.expenses.find((e) => e.id === Number(req.params.expenseId));
  if (!req.expense) throw new HttpError(404, 'Expense not found');
  next();
}

const savedProblems = (claim) =>
  claim.expenses.flatMap((expense) =>
    expense.flags.map((flag) => ({
      expenseId: expense.id,
      ruleId: flag.ruleId,
      rule: flag.rule.name,
      result: flag.severity.toLowerCase(),
      message: flag.message,
    }))
  );

async function sendClaim(req, res, status = 200) {
  const claim = await db.claim.findUnique({ where: { id: req.claim.id }, include: claimDetails });
  const editable = canEdit(req.user, claim);
  res.status(status).json({
    ...claim,
    totalCents: sumCents(claim.expenses),
    // While it can still change, show the live result. Afterwards show what was submitted.
    checks: editable ? await checkClaim(claim) : savedProblems(claim),
    canEdit: editable,
    actions: allowedActions(req.user, claim).filter((action) => action !== 'export'),
  });
}

router.get('/', async (req, res) => {
  const { user } = req;
  const others = {
    ownerId: { not: user.id },
    state: { not: 'DRAFT' },
    ...(!['FINANCE', 'ADMIN'].includes(user.role) && { owner: { managerId: user.id } }),
  };
  const claims = await db.claim.findMany({
    where: req.query.view === 'mine' ? { ownerId: user.id } : others,
    include: {
      owner: { select: { name: true, managerId: true, department: true } },
      expenses: { include: { flags: { where: { resolved: false } } } },
    },
    orderBy: { stateSince: 'desc' },
  });
  res.json(
    claims.map(({ expenses, ...claim }) => ({
      ...claim,
      totalCents: sumCents(expenses),
      flagCount: expenses.reduce((count, expense) => count + expense.flags.length, 0),
      needsMe:
        claim.ownerId !== user.id &&
        allowedActions(user, claim).some((action) => action !== 'export'),
    }))
  );
});

router.post('/', async (req, res) => {
  const { title } = titleSchema.parse(req.body);
  req.claim = await db.claim.create({ data: { title, ownerId: req.user.id } });
  await sendClaim(req, res, 201);
});

router.get('/:id', loadClaim, (req, res) => sendClaim(req, res));

router.delete('/:id', loadClaim, requireEditable, async (req, res) => {
  if (req.claim.state !== 'DRAFT') throw new HttpError(409, 'Only drafts can be deleted');
  await db.claim.delete({ where: { id: req.claim.id } });
  await Promise.all(req.claim.expenses.map((expense) => deleteReceipt(expense.receiptFile)));
  res.status(204).end();
});

router.post('/:id/expenses', loadClaim, requireEditable, async (req, res) => {
  const data = await parseExpense(req.body);
  await db.expense.create({ data: { ...data, claimId: req.claim.id } });
  await sendClaim(req, res, 201);
});

router.put('/:id/expenses/:expenseId', loadClaim, requireEditable, loadExpense, async (req, res) => {
  const data = await parseExpense(req.body);
  await db.expense.update({ where: { id: req.expense.id }, data });
  await sendClaim(req, res);
});

router.delete('/:id/expenses/:expenseId', loadClaim, requireEditable, loadExpense, async (req, res) => {
  await db.expense.delete({ where: { id: req.expense.id } });
  await deleteReceipt(req.expense.receiptFile);
  await sendClaim(req, res);
});

router.post(
  '/:id/expenses/:expenseId/receipt',
  loadClaim,
  requireEditable,
  loadExpense,
  upload,
  async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose a file');
    await db.expense.update({
      where: { id: req.expense.id },
      data: { receiptFile: req.file.filename, receiptName: req.file.originalname },
    });
    await deleteReceipt(req.expense.receiptFile);
    await sendClaim(req, res);
  }
);

router.get('/:id/expenses/:expenseId/receipt', loadClaim, loadExpense, (req, res) => {
  if (!req.expense.receiptFile) throw new HttpError(404, 'No receipt attached');
  res.sendFile(receiptPath(req.expense.receiptFile));
});

router.post('/:id/submit', loadClaim, async (req, res) => {
  const { claim, user } = req;
  nextState(claim, 'submit', user);
  if (!claim.owner.managerId) throw new HttpError(409, 'You have no manager set up');
  if (claim.expenses.length === 0) throw new HttpError(400, 'Add at least one expense');

  const results = await checkClaim(claim);
  const blocked = results.filter((result) => result.result === 'block');

  await db.$transaction(async (tx) => {
    await saveFlags(tx, claim, results);
    if (blocked.length > 0) return;
    await moveClaim(tx, claim, 'submit', user, {
      data: { totalCents: sumCents(claim.expenses), firstApproverId: null },
    });
  });
  if (blocked.length > 0) {
    throw new HttpError(422, 'Fix the blocked items before submitting', blocked);
  }
  await sendClaim(req, res);
});

const reviewSchema = z.object({
  action: z.enum(['start', 'approve', 'return', 'reject']),
  comment: z.string().max(500).optional(),
});

router.post('/:id/review', loadClaim, async (req, res) => {
  const { action, comment } = reviewSchema.parse(req.body);
  const { claim, user } = req;
  const isFirstApproval = claim.state === 'FINANCE_REVIEW' && action === 'approve';

  await db.$transaction((tx) =>
    moveClaim(tx, claim, action, user, {
      comment,
      data: isFirstApproval ? { firstApproverId: user.id } : {},
    })
  );
  await sendClaim(req, res);
});

module.exports = router;
