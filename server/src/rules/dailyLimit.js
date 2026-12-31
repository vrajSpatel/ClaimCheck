const { z } = require('zod');
const { formatCents, sumCents, toCents } = require('../money');
const { dayKey } = require('../dates');

module.exports = {
  type: 'dailyLimit',
  params: z.strictObject({ category: z.string(), maxPerDay: z.number().positive() }),
  example: { category: 'MEALS', maxPerDay: 60 },

  check(expense, { category, maxPerDay }, { expenses, otherExpenses }) {
    if (expense.category.code !== category) return null;

    const sameDay = [...expenses, ...otherExpenses].filter(
      (e) => e.category.code === category && dayKey(e.date) === dayKey(expense.date)
    );
    const total = sumCents(sameDay);
    if (total <= toCents(maxPerDay)) return null;
    return `${expense.category.name} on ${dayKey(expense.date)} come to $${formatCents(total)}. The limit is $${maxPerDay} per day.`;
  },
};
