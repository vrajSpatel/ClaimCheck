const { ruleTypes, evaluate } = require('../src/rules');

const meals = { id: 1, code: 'MEALS', name: 'Meals' };
const hotel = { id: 2, code: 'HOTEL', name: 'Hotel' };
const taxi = { id: 3, code: 'TAXI', name: 'Taxi' };
const mileage = { id: 4, code: 'MILEAGE', name: 'Mileage' };

const TUESDAY = '2026-03-10';
const SATURDAY = '2026-03-14';

const expense = (category, amountCents, fields = {}) => ({
  id: 1,
  claimId: 1,
  category,
  categoryId: category.id,
  amountCents,
  receiptFile: 'receipt.pdf',
  ...fields,
  date: new Date(fields.date || TUESDAY),
});

function check(type, item, { expenses = [item], otherExpenses = [], today = '2026-03-16' } = {}) {
  const rule = ruleTypes[type];
  return rule.check(item, rule.example, { expenses, otherExpenses, today: new Date(today) });
}

test.each(Object.values(ruleTypes))('$type has a valid example', ({ params, example }) => {
  expect(params.safeParse(example).success).toBe(true);
});

describe('dailyLimit', () => {
  test('allows exactly the limit', () => {
    expect(check('dailyLimit', expense(meals, 6000))).toBeNull();
  });

  test('flags one cent over', () => {
    expect(check('dailyLimit', expense(meals, 6001))).toMatch('$60.01');
  });

  test('counts meals already claimed that day on another claim', () => {
    const otherExpenses = [expense(meals, 4000, { claimId: 2 })];
    expect(check('dailyLimit', expense(meals, 3000), { otherExpenses })).toMatch('$70.00');
  });

  test('keeps different days and categories apart', () => {
    const item = expense(meals, 5000);
    const expenses = [item, expense(meals, 5000, { date: '2026-03-11' }), expense(taxi, 5000)];
    expect(check('dailyLimit', item, { expenses })).toBeNull();
  });
});

describe('nightlyLimit', () => {
  test('uses the limit for the city', () => {
    expect(check('nightlyLimit', expense(hotel, 44000, { city: 'TORONTO', nights: 2 }))).toBeNull();
    expect(check('nightlyLimit', expense(hotel, 44000, { city: 'HALIFAX', nights: 2 }))).toMatch(
      '$220.00 per night'
    );
  });
});

describe('receiptRequired', () => {
  test('only applies above the limit', () => {
    expect(check('receiptRequired', expense(taxi, 2500, { receiptFile: null }))).toBeNull();
    expect(check('receiptRequired', expense(taxi, 2501, { receiptFile: null }))).toMatch('$25');
  });

  test('skips mileage', () => {
    expect(check('receiptRequired', expense(mileage, 9000, { receiptFile: null }))).toBeNull();
  });
});

describe('weekendReason', () => {
  test('needs real text, not spaces', () => {
    expect(check('weekendReason', expense(taxi, 1000, { date: SATURDAY, reason: ' ' }))).toMatch(
      'reason'
    );
    expect(
      check('weekendReason', expense(taxi, 1000, { date: SATURDAY, reason: 'Expo' }))
    ).toBeNull();
  });

  test('ignores weekdays', () => {
    expect(check('weekendReason', expense(taxi, 1000))).toBeNull();
  });
});

describe('mileageRate', () => {
  test('compares the amount with km times rate', () => {
    expect(check('mileageRate', expense(mileage, 3185, { km: 45.5 }))).toBeNull();
    expect(check('mileageRate', expense(mileage, 3186, { km: 45.5 }))).toMatch('$31.85');
  });
});

describe('submissionWindow', () => {
  test('allows day 60 and flags day 61', () => {
    const item = expense(taxi, 1000, { date: '2026-01-01' });
    expect(check('submissionWindow', item, { today: '2026-03-02' })).toBeNull();
    expect(check('submissionWindow', item, { today: '2026-03-03' })).toMatch('61 days');
  });
});

describe('blockedCategory', () => {
  test('flags only the blocked category', () => {
    const alcohol = { id: 5, code: 'ALCOHOL', name: 'Alcohol' };
    expect(check('blockedCategory', expense(alcohol, 1000))).toMatch('not covered');
    expect(check('blockedCategory', expense(taxi, 1000))).toBeNull();
  });
});

describe('duplicateExpense', () => {
  test('needs the date, category and amount to match', () => {
    const otherExpenses = [expense(taxi, 4200, { claimId: 7 })];
    expect(check('duplicateExpense', expense(taxi, 4200), { otherExpenses })).toMatch('#7');
    expect(check('duplicateExpense', expense(taxi, 4201), { otherExpenses })).toBeNull();
    expect(check('duplicateExpense', expense(meals, 4200), { otherExpenses })).toBeNull();
  });
});

describe('evaluate', () => {
  const rule = {
    id: 1,
    name: 'No meals',
    type: 'blockedCategory',
    params: { category: 'MEALS' },
    severity: 'WARN',
    enabled: true,
  };
  const context = { expenses: [expense(meals, 100)], otherExpenses: [], today: new Date() };

  test('uses the severity set on the rule', () => {
    expect(evaluate([rule], context)[0].result).toBe('warn');
    expect(evaluate([{ ...rule, severity: 'BLOCK' }], context)[0].result).toBe('block');
  });

  test('skips rules that are turned off', () => {
    expect(evaluate([{ ...rule, enabled: false }], context)).toEqual([]);
  });
});
