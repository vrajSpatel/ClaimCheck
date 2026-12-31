const DAY_MS = 24 * 60 * 60 * 1000;

const dayKey = (date) => date.toISOString().slice(0, 10);

// Today's date in Halifax, stored as UTC midnight like the expense dates
const today = (now = new Date()) =>
  new Date(now.toLocaleDateString('en-CA', { timeZone: 'America/Halifax' }));

const daysBetween = (from, to) => Math.floor((to - from) / DAY_MS);

module.exports = { DAY_MS, dayKey, today, daysBetween };
