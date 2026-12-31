const db = require('./db');
const { evaluate } = require('./rules');
const { today } = require('./dates');

async function checkClaim(claim) {
  const [rules, otherExpenses] = await Promise.all([
    db.rule.findMany({ orderBy: { id: 'asc' } }),
    db.expense.findMany({
      where: {
        claimId: { not: claim.id },
        claim: { ownerId: claim.ownerId, state: { notIn: ['DRAFT', 'REJECTED'] } },
      },
      include: { category: true },
    }),
  ]);
  return evaluate(rules, { expenses: claim.expenses, otherExpenses, today: today() });
}

// Problems fixed since the last attempt are marked resolved rather than deleted
async function saveFlags(tx, claim, results) {
  await tx.policyFlag.updateMany({
    where: { expense: { claimId: claim.id } },
    data: { resolved: true },
  });
  for (const { expenseId, ruleId, result, message } of results) {
    if (result === 'pass') continue;
    const flag = { severity: result.toUpperCase(), message, resolved: false };
    await tx.policyFlag.upsert({
      where: { expenseId_ruleId: { expenseId, ruleId } },
      create: { expenseId, ruleId, ...flag },
      update: flag,
    });
  }
}

module.exports = { checkClaim, saveFlags };
