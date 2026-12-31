const { z } = require('zod');
const { dayKey } = require('../dates');

module.exports = {
  type: 'duplicateExpense',
  params: z.strictObject({}),
  example: {},

  check(expense, params, { otherExpenses }) {
    const match = otherExpenses.find(
      (e) =>
        e.categoryId === expense.categoryId &&
        e.amountCents === expense.amountCents &&
        dayKey(e.date) === dayKey(expense.date)
    );
    if (!match) return null;
    return `Claim #${match.claimId} already has the same date, category and amount.`;
  },
};
