const { db, as, clearDb } = require('./helpers');
const { seed } = require('../prisma/seed');

const toCents = (text) => Math.round(Number(text || 0) * 100);

afterAll(() => db.$disconnect());

test('exporting every approved seed claim matches the database to the cent', async () => {
  await clearDb();
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  await seed();
  log.mockRestore();

  const approved = await db.claim.findMany({
    where: { state: 'APPROVED' },
    include: { expenses: true },
  });
  const finance = await as('Grace Liu');
  const { body } = await finance.post('/api/exports');
  const { text } = await finance.get(`/api/exports/${body.id}/csv`);
  const rows = text.trim().split('\r\n').slice(1).map((row) => row.split(','));

  for (const claim of approved) {
    const lines = rows.filter((row) => Number(row[1]) === claim.id);
    const expected = claim.expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
    expect(lines.reduce((sum, row) => sum + toCents(row[5]), 0)).toBe(expected);
    expect(lines.reduce((sum, row) => sum + toCents(row[6]), 0)).toBe(expected);
  }
  expect(body.claims).toBe(approved.length);
  expect(rows.length).toBe(approved.reduce((sum, claim) => sum + claim.expenses.length + 1, 0));
  console.info(`${approved.length} claims, ${rows.length} journal lines, $${body.totalCents / 100}`);
}, 30_000);
