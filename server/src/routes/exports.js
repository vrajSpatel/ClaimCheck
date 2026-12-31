const { Router } = require('express');
const db = require('../db');
const { today } = require('../dates');
const { HttpError } = require('../errors');
const { buildJournal, checkBalance, toCsv } = require('../journal');
const { moveClaim } = require('../workflow');

const router = Router();

const approvedClaims = () =>
  db.claim.findMany({
    where: { state: 'APPROVED' },
    include: {
      owner: { include: { department: true } },
      expenses: { include: { category: true }, orderBy: { id: 'asc' } },
    },
    orderBy: { id: 'asc' },
  });

router.get('/', async (req, res) => {
  const [claims, exports] = await Promise.all([
    approvedClaims(),
    db.export.findMany({
      select: {
        id: true,
        createdAt: true,
        totalCents: true,
        createdBy: { select: { name: true } },
        _count: { select: { claims: true } },
      },
      orderBy: { id: 'desc' },
    }),
  ]);
  res.json({ pending: buildJournal(claims), exports });
});

router.post('/', async (req, res) => {
  const claims = await approvedClaims();
  if (claims.length === 0) throw new HttpError(409, 'There are no approved claims to export');

  const lines = buildJournal(claims);
  const totalCents = checkBalance(lines);

  const created = await db.$transaction(
    async (tx) => {
      const record = await tx.export.create({
        data: { userId: req.user.id, totalCents, csv: toCsv(lines, today()) },
      });
      for (const claim of claims) {
        await moveClaim(tx, claim, 'export', req.user, { data: { exportId: record.id } });
      }
      return record;
    },
    { timeout: 30_000 }
  );
  res.status(201).json({ id: created.id, totalCents, claims: claims.length });
});

router.get('/:id/csv', async (req, res) => {
  const id = Number(req.params.id);
  const record = Number.isInteger(id) && (await db.export.findUnique({ where: { id } }));
  if (!record) throw new HttpError(404, 'Export not found');
  res.attachment(`journal-${record.id}.csv`).type('text/csv').send(record.csv);
});

module.exports = router;
