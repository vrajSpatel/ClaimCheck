const { z } = require('zod');

module.exports = {
  type: 'weekendReason',
  params: z.strictObject({}),
  example: {},

  check(expense) {
    const isWeekend = [0, 6].includes(expense.date.getUTCDay());
    if (!isWeekend || expense.reason?.trim()) return null;
    return 'This was on a weekend. Add a reason.';
  },
};
