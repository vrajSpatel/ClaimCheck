require('dotenv').config({ quiet: true });
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../src/db');
const { DAY_MS, today } = require('../src/dates');
const { sumCents } = require('../src/money');
const { receiptPath } = require('../src/receipts');
const { evaluate } = require('../src/rules');
const { nextState } = require('../src/workflow');
const { loadReference } = require('./reference');

function copyReceipt() {
  const name = `${crypto.randomUUID()}.pdf`;
  fs.copyFileSync(path.join(__dirname, 'sample-receipt.pdf'), receiptPath(name));
  return name;
}

const daysAgo = (days) => new Date(today() - days * DAY_MS);

// Moves back to Friday so seeded expenses don't all need a weekend reason
function weekday(days) {
  const date = daysAgo(days);
  while ([0, 6].includes(date.getUTCDay())) date.setUTCDate(date.getUTCDate() - 1);
  return date;
}

const cents = (base, n, spread) => base + ((n * 7919) % spread);

const meal = (n, day, base = 2200) => ({
  code: 'MEALS',
  vendor: ['The Bluenose', 'Pho Hoang', 'Sandwich Box', 'Harbour Cafe'][n % 4],
  amountCents: cents(base, n, 2500),
  date: weekday(day),
});
const taxi = (n, day) => ({
  code: 'TAXI',
  vendor: ['City Cab', 'Casino Taxi', 'Beck Taxi'][n % 3],
  amountCents: cents(1450, n, 3000),
  date: weekday(day),
});
const hotel = (n, day, city, nights, nightly) => ({
  code: 'HOTEL',
  vendor: city === 'TORONTO' ? 'Front Street Hotel' : 'Citadel Inn',
  amountCents: cents(nightly, n, 1500) * nights,
  date: weekday(day),
  city,
  nights,
});
const flight = (n, day) => ({
  code: 'FLIGHT',
  vendor: 'Maritime Air',
  amountCents: cents(31000, n, 24000),
  date: weekday(day),
});
const drive = (n, day) => {
  const km = 40 + ((n * 37) % 160);
  return { code: 'MILEAGE', vendor: 'Own car', km, amountCents: km * 70, date: weekday(day) };
};
const supplies = (n, day, base = 1800) => ({
  code: 'SUPPLIES',
  vendor: 'Office Depot',
  amountCents: cents(base, n, 9000),
  date: weekday(day),
});

const templates = [
  (n, day) => ['Client visit in Toronto', [flight(n, day), hotel(n, day, 'TORONTO', 2, 21900), meal(n, day), taxi(n, day)]],
  (n, day) => ['Site visit', [drive(n, day), meal(n, day)]],
  (n, day) => ['Team lunch with a customer', [meal(n, day, 6400), taxi(n, day)]],
  (n, day) => ['Desk supplies', [supplies(n, day)]],
  (n, day) => ['Halifax office week', [flight(n, day), hotel(n, day, 'HALIFAX', 3, 19400), meal(n, day), meal(n + 1, day - 1)]],
  (n, day) => ['Supplier meeting', [drive(n, day), meal(n, day), taxi(n + 2, day)]],
];

const largeClaim = (n, day) => [
  'Trade show booth',
  [supplies(n, day, 165000), flight(n, day), hotel(n, day, 'TORONTO', 3, 23000)],
];

const paths = {
  DRAFT: [],
  SUBMITTED: ['submit'],
  MANAGER_REVIEW: ['submit', 'start'],
  FINANCE_REVIEW: ['submit', 'start', 'approve'],
  RETURNED: ['submit', 'start', 'return'],
  REJECTED: ['submit', 'start', 'approve', 'reject'],
  APPROVED: ['submit', 'start', 'approve', 'approve'],
};

// state and how many claims to create in it
const plan = [
  ['APPROVED', 24],
  ['SUBMITTED', 5],
  ['MANAGER_REVIEW', 4],
  ['FINANCE_REVIEW', 6],
  ['RETURNED', 3],
  ['REJECTED', 3],
  ['DRAFT', 3],
];

const comments = {
  return: 'Please add the hotel bill, the receipt only shows the deposit.',
  reject: 'This was already paid on the company card.',
};

async function addClaim({ n, owner, state, template, categories, rules, finance }) {
  const steps = paths[state];
  const start = state === 'APPROVED' || state === 'REJECTED' ? 14 + (n % 25) : 4 + (n % 9);
  const [title, expenses] = template(n, start + 3);
  const lines = expenses.map(({ code, ...expense }) => ({
    ...expense,
    categoryId: categories[code].id,
    receiptFile: code === 'MILEAGE' ? null : copyReceipt(),
    receiptName: code === 'MILEAGE' ? null : 'receipt.pdf',
  }));

  const claim = await db.claim.create({
    data: {
      title,
      ownerId: owner.id,
      createdAt: daysAgo(start + 1),
      totalCents: steps.length ? sumCents(lines) : 0,
      expenses: { create: lines },
    },
    include: { owner: true, expenses: { include: { category: true } } },
  });
  if (steps.length === 0) return;

  const problems = evaluate(rules, {
    expenses: claim.expenses,
    otherExpenses: [],
    today: today(),
  }).filter((result) => result.result !== 'pass');
  await db.policyFlag.createMany({
    data: problems.map(({ expenseId, ruleId, result, message }) => ({
      expenseId,
      ruleId,
      message,
      severity: result.toUpperCase(),
    })),
  });

  let at = daysAgo(start).getTime() + 14 * 60 * 60 * 1000;
  for (const [i, action] of steps.entries()) {
    const reviewer = finance.filter((user) => user.id !== owner.id)[n % 2];
    const actor =
      { DRAFT: owner, SUBMITTED: { id: owner.managerId }, MANAGER_REVIEW: { id: owner.managerId } }[
        claim.state
      ] || reviewer;
    if (i > 0) at += (6 + ((n * 13 + i * 17) % 40)) * 60 * 60 * 1000;

    const toState = nextState(claim, action, actor, comments[action]);
    await db.auditLog.create({
      data: {
        claimId: claim.id,
        actorId: actor.id,
        fromState: claim.state,
        toState,
        comment: comments[action],
        createdAt: new Date(at),
      },
    });
    if (toState === 'SECOND_REVIEW') claim.firstApproverId = actor.id;
    claim.state = toState;
  }
  await db.claim.update({
    where: { id: claim.id },
    data: {
      state: claim.state,
      stateSince: new Date(at),
      firstApproverId: claim.firstApproverId,
    },
  });
}

async function seed() {
  if ((await db.user.count()) > 0) {
    console.log('Data is already there, nothing to seed');
    return;
  }
  await loadReference(db, await bcrypt.hash('password123', 10));

  const users = await db.user.findMany({ orderBy: { id: 'asc' } });
  const claimants = users.filter((user) => user.role === 'EMPLOYEE');
  const categories = Object.fromEntries(
    (await db.category.findMany()).map((category) => [category.code, category])
  );
  const shared = {
    categories,
    rules: await db.rule.findMany(),
    finance: users.filter((user) => user.role === 'FINANCE'),
  };

  let n = 0;
  for (const [state, count] of plan) {
    for (let i = 0; i < count; i++, n++) {
      const template = state === 'FINANCE_REVIEW' && i === 0 ? largeClaim : templates[n % templates.length];
      await addClaim({ ...shared, n, owner: claimants[n % claimants.length], state, template });
    }
  }
  console.log(`Seeded ${users.length} people and ${n} claims`);
}

module.exports = { seed };

if (require.main === module) {
  seed()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
}
