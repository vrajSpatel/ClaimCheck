const { z } = require('zod');
const { toCents } = require('../money');

module.exports = {
  type: 'receiptRequired',
  params: z.strictObject({ over: z.number().nonnegative(), except: z.array(z.string()) }),
  example: { over: 25, except: ['MILEAGE'] },

  check(expense, { over, except }) {
    if (expense.receiptFile || except.includes(expense.category.code)) return null;
    if (expense.amountCents <= toCents(over)) return null;
    return `Attach a receipt. Anything over $${over} needs one.`;
  },
};
