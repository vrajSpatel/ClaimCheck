const { z } = require('zod');
const { formatCents, toCents } = require('../money');

module.exports = {
  type: 'nightlyLimit',
  params: z.strictObject({
    category: z.string(),
    maxPerNight: z.strictObject({ HALIFAX: z.number().positive(), TORONTO: z.number().positive() }),
  }),
  example: { category: 'HOTEL', maxPerNight: { HALIFAX: 200, TORONTO: 250 } },

  check(expense, { category, maxPerNight }) {
    if (expense.category.code !== category) return null;

    const max = maxPerNight[expense.city];
    if (expense.amountCents <= toCents(max) * expense.nights) return null;
    const city = expense.city === 'TORONTO' ? 'Toronto' : 'Halifax';
    return `This is $${formatCents(expense.amountCents / expense.nights)} per night. The limit in ${city} is $${max}.`;
  },
};
