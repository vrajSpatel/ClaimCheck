const { z } = require('zod');
const { formatCents, toCents } = require('../money');

module.exports = {
  type: 'mileageRate',
  params: z.strictObject({ category: z.string(), ratePerKm: z.number().positive() }),
  example: { category: 'MILEAGE', ratePerKm: 0.7 },

  check(expense, { category, ratePerKm }) {
    if (expense.category.code !== category) return null;

    const max = toCents(expense.km * ratePerKm);
    if (expense.amountCents <= max) return null;
    return `${expense.km} km at $${ratePerKm.toFixed(2)} per km is $${formatCents(max)}, not $${formatCents(expense.amountCents)}.`;
  },
};
