const bcrypt = require('bcryptjs');
const request = require('supertest');
const { app, db, as, resetDb, addExpense, newClaim, daysAgo } = require('./helpers');

let employee, manager, finance, admin;

beforeEach(async () => {
  await resetDb();
  employee = await as('Aisha Bello');
  manager = await as('Nadia Karim');
  finance = await as('Grace Liu');
  admin = await as('Tom Becker');
});

afterAll(() => db.$disconnect());

const supplies = { category: 'Office supplies', amountCents: 5000 };

test('login checks the password and never returns the hash', async () => {
  await db.user.update({
    where: { id: employee.id },
    data: { passwordHash: await bcrypt.hash('secret', 4) },
  });
  const login = (password) =>
    request(app).post('/api/login').send({ email: 'aisha@northlane.example', password });

  expect((await login('wrong')).status).toBe(401);
  const res = await login('secret');
  expect(res.status).toBe(200);
  expect(res.body.user.passwordHash).toBeUndefined();
});

test('requests without a valid token are refused', async () => {
  expect((await request(app).get('/api/claims')).status).toBe(401);
  const res = await request(app).get('/api/claims').set('Authorization', 'Bearer nope');
  expect(res.status).toBe(401);
});

test('exports, reports and rules are limited by role', async () => {
  expect((await admin.post('/api/exports')).status).toBe(403);
  expect((await manager.get('/api/reports')).status).toBe(403);
  expect((await finance.get('/api/rules')).status).toBe(403);
  expect((await admin.get('/api/reports')).status).toBe(200);
});

test('a draft is private until it is submitted', async () => {
  const id = await newClaim(employee, supplies);
  expect((await manager.get(`/api/claims/${id}`)).status).toBe(404);
  expect((await finance.get(`/api/claims/${id}`)).status).toBe(404);

  await employee.post(`/api/claims/${id}/submit`);
  expect((await manager.get(`/api/claims/${id}`)).status).toBe(200);
  expect((await manager.get('/api/claims')).body).toMatchObject([{ id, needsMe: true }]);
  expect((await finance.get('/api/claims')).body).toMatchObject([{ id, needsMe: false }]);
});

test('a submitted claim cannot be changed or deleted', async () => {
  const id = await newClaim(employee, supplies);
  const { body } = await employee.post(`/api/claims/${id}/submit`);
  const expense = `/api/claims/${id}/expenses/${body.expenses[0].id}`;

  expect((await addExpense(employee, id, supplies)).status).toBe(403);
  expect((await employee.delete(expense)).status).toBe(403);
  expect((await employee.delete(`/api/claims/${id}`)).status).toBe(403);
});

test('only people who can see the claim can open its receipt', async () => {
  const id = await newClaim(employee, supplies);
  const { body } = await employee.post(`/api/claims/${id}/submit`);
  const url = `/api/claims/${id}/expenses/${body.expenses[0].id}/receipt`;
  const other = await as('Liam Murphy');

  expect((await manager.get(url)).headers['content-type']).toBe('application/pdf');
  expect((await other.get(url)).status).toBe(404);
});

test.each([
  ['a future date', { date: daysAgo(-2) }],
  ['a negative amount', { amountCents: -100 }],
  ['a hotel without nights', { category: 'Hotel', city: 'TORONTO' }],
  ['mileage without a distance', { category: 'Mileage' }],
])('an expense with %s is refused', async (name, fields) => {
  const id = await newClaim(employee);
  const res = await addExpense(employee, id, { ...supplies, receipt: false, ...fields });
  expect(res.status).toBe(400);
});

test('an empty claim cannot be submitted', async () => {
  const id = await newClaim(employee);
  const res = await employee.post(`/api/claims/${id}/submit`);
  expect(res.body.error).toBe('Add at least one expense');
});

test('two reviewers acting at once: only one wins', async () => {
  const id = await newClaim(employee, supplies);
  await employee.post(`/api/claims/${id}/submit`);
  const start = () => manager.post(`/api/claims/${id}/review`, { action: 'start' });

  const statuses = (await Promise.all([start(), start()])).map((res) => res.status).sort();
  expect(statuses).toEqual([200, 409]);
  expect(await db.auditLog.count({ where: { claimId: id, toState: 'MANAGER_REVIEW' } })).toBe(1);
});

test('fixed problems stay in the report but leave the claim', async () => {
  const id = await newClaim(employee, { ...supplies, receipt: false });
  expect((await employee.post(`/api/claims/${id}/submit`)).status).toBe(422);

  const expense = await db.expense.findFirst({ where: { claimId: id } });
  await employee.attach(
    `/api/claims/${id}/expenses/${expense.id}/receipt`,
    'receipt.png',
    'image/png'
  );
  await employee.post(`/api/claims/${id}/submit`);

  expect((await manager.get(`/api/claims/${id}`)).body.checks).toEqual([]);
  expect((await finance.get('/api/reports')).body.flags).toEqual([
    { rule: 'Receipt required', count: 1 },
  ]);
});

test('an unbalanced claim stops the whole export', async () => {
  const id = await newClaim(employee, supplies);
  await db.claim.update({ where: { id }, data: { state: 'APPROVED', totalCents: 4999 } });
  jest.spyOn(console, 'error').mockImplementationOnce(() => {});

  expect((await finance.post('/api/exports')).status).toBe(500);
  expect(await db.export.count()).toBe(0);
  expect((await db.claim.findUnique({ where: { id } })).state).toBe('APPROVED');
});

test('admin can add a rule but not with bad settings', async () => {
  const rule = { name: 'No taxis', type: 'blockedCategory', severity: 'WARN', enabled: true };
  const bad = await admin.post('/api/rules', { ...rule, params: { categry: 'TAXI' } });
  expect(bad.status).toBe(400);

  await admin.post('/api/rules', { ...rule, params: { category: 'TAXI' } });
  const id = await newClaim(employee, { category: 'Taxi', amountCents: 1000 });
  const { body } = await employee.get(`/api/claims/${id}`);
  expect(body.checks.find((check) => check.rule === 'No taxis').result).toBe('warn');
});
