const { Router } = require('express');
const db = require('../db');
const { DAY_MS, daysBetween } = require('../dates');

const router = Router();

const WAITING_DAYS = 5;
const REVIEW_STATES = ['SUBMITTED', 'MANAGER_REVIEW', 'FINANCE_REVIEW', 'SECOND_REVIEW'];

async function spendByDepartment() {
  const expenses = await db.expense.findMany({
    where: { claim: { state: { in: ['APPROVED', 'EXPORTED'] } } },
    select: {
      amountCents: true,
      category: { select: { name: true } },
      claim: { select: { owner: { select: { department: { select: { name: true } } } } } },
    },
  });
  const spend = {};
  for (const { amountCents, category, claim } of expenses) {
    const row = (spend[claim.owner.department.name] ??= {});
    row[category.name] = (row[category.name] || 0) + amountCents;
  }
  return spend;
}

// Time in a stage is the gap between arriving in it and the next audit entry
async function averageDaysPerStage() {
  const logs = await db.auditLog.findMany({ orderBy: [{ claimId: 'asc' }, { id: 'asc' }] });
  const stages = Object.fromEntries(REVIEW_STATES.map((state) => [state, { total: 0, count: 0 }]));
  for (let i = 1; i < logs.length; i++) {
    const stage = stages[logs[i].fromState];
    if (!stage || logs[i].claimId !== logs[i - 1].claimId) continue;
    stage.total += logs[i].createdAt - logs[i - 1].createdAt;
    stage.count += 1;
  }
  return REVIEW_STATES.map((state) => {
    const { total, count } = stages[state];
    return { state, count, days: count ? total / count / DAY_MS : null };
  });
}

async function commonFlags() {
  const groups = await db.policyFlag.groupBy({ by: ['ruleId'], _count: true });
  const rules = await db.rule.findMany();
  return groups
    .map((group) => ({
      rule: rules.find((rule) => rule.id === group.ruleId).name,
      count: group._count,
    }))
    .sort((a, b) => b.count - a.count);
}

async function waitingClaims() {
  const now = new Date();
  const claims = await db.claim.findMany({
    where: {
      state: { in: REVIEW_STATES },
      stateSince: { lt: new Date(now - WAITING_DAYS * DAY_MS) },
    },
    include: { owner: { select: { name: true } } },
    orderBy: { stateSince: 'asc' },
  });
  return claims.map(({ id, title, state, stateSince, totalCents, owner }) => ({
    id,
    title,
    state,
    totalCents,
    owner: owner.name,
    days: daysBetween(stateSince, now),
  }));
}

router.get('/', async (req, res) => {
  const [spend, stages, flags, waiting] = await Promise.all([
    spendByDepartment(),
    averageDaysPerStage(),
    commonFlags(),
    waitingClaims(),
  ]);
  res.json({ spend, stages, flags, waiting });
});

module.exports = router;
