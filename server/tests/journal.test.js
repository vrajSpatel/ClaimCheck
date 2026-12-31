const { buildJournal, checkBalance, toCsv } = require('../src/journal');

const line = (name, glCode, vendor, amountCents) => ({
  category: { name, glCode },
  vendor,
  amountCents,
});

const claim = (fields) => ({
  id: 12,
  totalCents: 5030,
  owner: { name: 'Aisha Bello', department: { costCentre: 'CC-100' } },
  expenses: [line('Meals', '6410', 'Cafe', 2010), line('Taxi', '6430', 'City Cab', 3020)],
  ...fields,
});

test('writes a debit per expense and one credit per claim', () => {
  const csv = toCsv(buildJournal([claim()]), new Date('2026-03-10'));
  expect(csv.split('\r\n')).toEqual([
    'Date,Claim,GL code,Cost centre,Description,Debit,Credit',
    '2026-03-10,12,6410,CC-100,Meals - Cafe,20.10,',
    '2026-03-10,12,6430,CC-100,Taxi - City Cab,30.20,',
    '2026-03-10,12,2100,CC-100,Owed to Aisha Bello,,50.30',
    '',
  ]);
});

test('returns the total when the journal balances', () => {
  expect(checkBalance(buildJournal([claim()]))).toBe(5030);
});

test('fails when a claim is one cent out', () => {
  expect(() => checkBalance(buildJournal([claim({ totalCents: 5031 })]))).toThrow('claim 12');
});

test('fails when two wrong claims cancel each other out', () => {
  const claims = [claim({ id: 1, totalCents: 5031 }), claim({ id: 2, totalCents: 5029 })];
  expect(() => checkBalance(buildJournal(claims))).toThrow('claim 1, 2');
});

test('escapes commas, quotes and spreadsheet formulas', () => {
  const [entry] = buildJournal([claim()]);
  const cell = (description) => toCsv([{ ...entry, description }], new Date('2026-03-10'));
  expect(cell('Smith, "Bo"')).toContain('"Smith, ""Bo"""');
  expect(cell('=1+1')).toContain(",'=1+1,");
});
