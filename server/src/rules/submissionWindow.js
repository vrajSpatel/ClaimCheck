const { z } = require('zod');
const { daysBetween } = require('../dates');

module.exports = {
  type: 'submissionWindow',
  params: z.strictObject({ days: z.number().int().positive() }),
  example: { days: 60 },

  check(expense, { days }, { today }) {
    const age = daysBetween(expense.date, today);
    if (age <= days) return null;
    return `This expense is ${age} days old. Claims must be made within ${days} days.`;
  },
};
