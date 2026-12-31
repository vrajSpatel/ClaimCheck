const { formatCents } = require('./money');
const { dayKey } = require('./dates');

const EMPLOYEE_PAYABLE = '2100';

const HEADER = ['Date', 'Claim', 'GL code', 'Cost centre', 'Description', 'Debit', 'Credit'];

// One debit per expense and one credit per claim for what the company owes the employee.
// The credit uses the total saved at submission, so a line changed since then won't balance.
function buildJournal(claims) {
  return claims.flatMap((claim) => {
    const { costCentre } = claim.owner.department;
    const debits = claim.expenses.map((expense) => ({
      claimId: claim.id,
      glCode: expense.category.glCode,
      costCentre,
      description: `${expense.category.name} - ${expense.vendor}`,
      debitCents: expense.amountCents,
      creditCents: 0,
    }));
    const credit = {
      claimId: claim.id,
      glCode: EMPLOYEE_PAYABLE,
      costCentre,
      description: `Owed to ${claim.owner.name}`,
      debitCents: 0,
      creditCents: claim.totalCents,
    };
    return [...debits, credit];
  });
}

function checkBalance(lines) {
  const difference = {};
  for (const line of lines) {
    difference[line.claimId] =
      (difference[line.claimId] || 0) + line.debitCents - line.creditCents;
  }
  const unbalanced = Object.keys(difference).filter((id) => difference[id] !== 0);
  if (unbalanced.length > 0) {
    throw new Error(`Journal does not balance for claim ${unbalanced.join(', ')}`);
  }
  return lines.reduce((sum, line) => sum + line.debitCents, 0);
}

function csvCell(value) {
  let text = String(value);
  // Stops Excel running a vendor name like "=HYPERLINK(...)" as a formula
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(lines, date) {
  const rows = lines.map((line) => [
    dayKey(date),
    line.claimId,
    line.glCode,
    line.costCentre,
    line.description,
    line.debitCents ? formatCents(line.debitCents) : '',
    line.creditCents ? formatCents(line.creditCents) : '',
  ]);
  return [HEADER, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

module.exports = { buildJournal, checkBalance, toCsv };
