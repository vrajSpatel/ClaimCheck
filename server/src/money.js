// Amounts are whole cents everywhere so sums are always exact.
const formatCents = (cents) => (cents / 100).toFixed(2);

const toCents = (dollars) => Math.round(dollars * 100);

const sumCents = (items) => items.reduce((sum, item) => sum + item.amountCents, 0);

module.exports = { formatCents, toCents, sumCents };
