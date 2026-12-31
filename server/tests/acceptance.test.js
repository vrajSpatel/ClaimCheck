const fs = require('fs');
const path = require('path');
const { autoBindSteps, parseFeature } = require('jest-cucumber');
const { db, as, resetDb, daysAgo, lastSaturday, addExpense, newClaim } = require('./helpers');

const stories = fs.readFileSync(path.join(__dirname, '../../docs/user-stories.md'), 'utf8');
const scenarios = [...stories.matchAll(/```gherkin\r?\n([\s\S]*?)```/g)].map((match) => match[1]);
const feature = parseFeature(`Feature: User stories\n\n${scenarios.join('\n')}`);

const cents = (amount) => Math.round(Number(amount.replace(/[$,]/g, '')) * 100);
const stateName = (label) => label.toUpperCase().replace(' ', '_');

let employee, manager, finance, secondFinance, admin;
let claimId;
let response;

beforeEach(async () => {
  await resetDb();
  employee = await as('Aisha Bello');
  manager = await as('Nadia Karim');
  finance = await as('Grace Liu');
  secondFinance = await as('Daniel Osei');
  admin = await as('Tom Becker');
});

afterAll(() => db.$disconnect());

const submit = (client) => client.post(`/api/claims/${claimId}/submit`);
const review = (client, action, comment) =>
  client.post(`/api/claims/${claimId}/review`, { action, comment });
const currentClaim = () => db.claim.findUnique({ where: { id: claimId } });

async function claimInManagerReview(amount, owner = employee, reviewer = manager) {
  claimId = await newClaim(owner, { category: 'Office supplies', amountCents: cents(amount) });
  await submit(owner);
  await review(reviewer, 'start');
}

async function setMealLimit(client, maxPerDay) {
  const rule = await db.rule.findUnique({ where: { name: 'Daily meal limit' } });
  response = await client.put(`/api/rules/${rule.id}`, {
    ...rule,
    params: { ...rule.params, maxPerDay: Number(maxPerDay) },
  });
}

const steps = ({ given, when, then }) => {
  given('an employee in Halifax has a draft claim', async () => {
    claimId = await newClaim(employee);
  });

  given(
    /^an employee in Halifax has already submitted a (\S+) "(.*)" expense$/,
    async (amount, category) => {
      claimId = await newClaim(employee, { category, amountCents: cents(amount) });
      await submit(employee);
    }
  );

  given('the employee starts another claim', async () => {
    claimId = await newClaim(employee);
  });

  given(
    /^the claim has a (\S+) "([^"]*)" expense( without a receipt)?(?: dated (last Saturday|\d+ days ago))?(?: because "(.*)")?$/,
    async (amount, category, noReceipt, dated, reason) => {
      const date = dated === 'last Saturday' ? lastSaturday() : dated && daysAgo(parseInt(dated));
      response = await addExpense(employee, claimId, {
        category,
        amountCents: cents(amount),
        receipt: !noReceipt,
        ...(date && { date }),
        ...(reason && { reason }),
      });
    }
  );

  given(/^the claim has a (\d+) night hotel stay in (.*) for (\S+)$/, async (nights, city, amount) => {
    await addExpense(employee, claimId, {
      category: 'Hotel',
      amountCents: cents(amount),
      nights: Number(nights),
      city: city.toUpperCase(),
    });
  });

  given(/^the claim has a (\d+) km drive for (\S+)$/, async (km, amount) => {
    await addExpense(employee, claimId, {
      category: 'Mileage',
      amountCents: cents(amount),
      km: Number(km),
      receipt: false,
    });
  });

  given(/^a (\S+) claim is in manager review$/, (amount) => claimInManagerReview(amount));

  given(/^a (\S+) claim is in finance review$/, async (amount) => {
    await claimInManagerReview(amount);
    await review(manager, 'approve');
  });

  given(/^a (\S+) claim has been approved$/, async (amount) => {
    await claimInManagerReview(amount);
    await review(manager, 'approve');
    await review(finance, 'approve');
  });

  given(/^a finance reviewer has their own (\S+) claim in finance review$/, async (amount) => {
    const financeManager = await as('Robert Lang');
    await claimInManagerReview(amount, finance, financeManager);
    await review(financeManager, 'approve');
  });

  given(/^the claim has been waiting for (\d+) days$/, async (days) => {
    const stateSince = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    await db.claim.update({ where: { id: claimId }, data: { stateSince } });
  });

  when(/^the employee attaches "(.*)"$/, async (name) => {
    const { id } = await db.expense.findFirst({ where: { claimId } });
    const type = name.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream';
    response = await employee.attach(`/api/claims/${claimId}/expenses/${id}/receipt`, name, type);
  });

  when('the employee checks the claim', async () => {
    response = await employee.get(`/api/claims/${claimId}`);
  });

  when('the employee submits the claim', async () => {
    response = await submit(employee);
  });

  when('another employee opens the claim', async () => {
    const other = await as('Liam Murphy');
    response = await other.get(`/api/claims/${claimId}`);
  });

  when(
    /^(the manager|finance|a second finance reviewer) (approve|return|reject)s the claim(?: with "(.*)")?$/,
    async (who, action, comment) => {
      const clients = { 'the manager': manager, finance, 'a second finance reviewer': secondFinance };
      response = await review(clients[who], action, comment);
    }
  );

  when(/^the (admin|manager) sets the daily meal limit to \$(\d+)$/, (who, limit) =>
    setMealLimit(who === 'admin' ? admin : manager, limit)
  );

  when('finance runs the export', async () => {
    response = await finance.post('/api/exports');
  });

  when('finance opens the reports', async () => {
    response = await finance.get('/api/reports');
  });

  then(/^the claim total is (\S+)$/, (amount) => {
    expect(response.body.totalCents).toBe(cents(amount));
  });

  then('the expense has a receipt', () => {
    expect(response.body.expenses[0].receiptName).toBe('taxi.pdf');
  });

  then(/^the "(.*)" result is "(.*)"$/, (rule, expected) => {
    const results = response.body.checks.filter((check) => check.rule === rule);
    expect(results.length).toBeGreaterThan(0);
    for (const { result } of results) expect(result).toBe(expected);
  });

  then(/^the request is refused with "(.*)"$/, (message) => {
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.body.error).toBe(message);
  });

  then(/^the claim status is "(.*)"$/, async (label) => {
    expect((await currentClaim()).state).toBe(stateName(label));
  });

  then(
    /^the last audit entry is from "(.*)" to "(.*)" by the manager with "(.*)"$/,
    async (from, to, comment) => {
      const entry = await db.auditLog.findFirst({ where: { claimId }, orderBy: { id: 'desc' } });
      expect(entry).toMatchObject({
        actorId: manager.id,
        fromState: stateName(from),
        toState: stateName(to),
        comment,
      });
    }
  );

  then('the journal debits equal the credits', async () => {
    const { text } = await finance.get(`/api/exports/${response.body.id}/csv`);
    const rows = text.trim().split('\r\n').slice(1).map((row) => row.split(','));
    const total = (column) => rows.reduce((sum, row) => sum + cents(row[column] || '0'), 0);
    expect(total(5)).toBe(12000);
    expect(total(6)).toBe(12000);
  });

  then('the claim is listed as waiting too long', () => {
    expect(response.body.waiting.map((claim) => claim.id)).toContain(claimId);
  });
};

autoBindSteps([feature], [steps]);
