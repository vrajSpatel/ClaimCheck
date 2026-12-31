const { z } = require('zod');

module.exports = {
  type: 'blockedCategory',
  params: z.strictObject({ category: z.string() }),
  example: { category: 'ALCOHOL' },

  check(expense, { category }) {
    if (expense.category.code !== category) return null;
    return `${expense.category.name} is not covered by company policy.`;
  },
};
