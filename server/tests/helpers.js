const request = require('supertest');
const app = require('../src/app');
const { signToken } = require('../src/auth');
const db = require('../src/db');
const { DAY_MS, dayKey, today } = require('../src/dates');
const { loadReference, emailFor } = require('../prisma/reference');

async function clearDb() {
  await db.$executeRaw`TRUNCATE "Department", "User", "Category", "Claim", "Expense", "Rule", "PolicyFlag", "AuditLog", "Export" RESTART IDENTITY CASCADE`;
}

async function resetDb() {
  await clearDb();
  await loadReference(db, 'no-login');
}

// Returns an API client signed in as this person
async function as(name) {
  const user = await db.user.findUnique({ where: { email: emailFor(name) } });
  const auth = { Authorization: `Bearer ${signToken(user)}` };
  return {
    id: user.id,
    get: (url) => request(app).get(url).set(auth),
    post: (url, body) => request(app).post(url).set(auth).send(body),
    put: (url, body) => request(app).put(url).set(auth).send(body),
    delete: (url) => request(app).delete(url).set(auth),
    attach: (url, name, type) =>
      request(app).post(url).set(auth).attach('receipt', Buffer.from('file'), {
        filename: name,
        contentType: type,
      }),
  };
}

const daysAgo = (days) => dayKey(new Date(today() - days * DAY_MS));

function lastDayMatching(test) {
  let days = 1;
  while (!test(new Date(daysAgo(days)).getUTCDay())) days++;
  return daysAgo(days);
}

const lastSaturday = () => lastDayMatching((day) => day === 6);
const lastWeekday = () => lastDayMatching((day) => day !== 0 && day !== 6);

async function addExpense(client, claimId, { category, receipt = true, ...fields }) {
  const { id: categoryId } = await db.category.findFirst({ where: { name: category } });
  const body = { categoryId, date: lastWeekday(), vendor: 'Test vendor', ...fields };
  const res = await client.post(`/api/claims/${claimId}/expenses`, body);
  if (res.status !== 201 || !receipt) return res;

  const expense = res.body.expenses.reduce((a, b) => (a.id > b.id ? a : b));
  return client.attach(
    `/api/claims/${claimId}/expenses/${expense.id}/receipt`,
    'receipt.pdf',
    'application/pdf'
  );
}

async function newClaim(client, expense) {
  const res = await client.post('/api/claims', { title: 'Test claim' });
  if (expense) await addExpense(client, res.body.id, expense);
  return res.body.id;
}

module.exports = { app, db, as, clearDb, resetDb, daysAgo, lastSaturday, addExpense, newClaim };
