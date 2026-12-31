const departments = [
  { name: 'Sales', costCentre: 'CC-100' },
  { name: 'Operations', costCentre: 'CC-200' },
  { name: 'Finance', costCentre: 'CC-300' },
];

const categories = [
  { code: 'MEALS', name: 'Meals', glCode: '6410' },
  { code: 'HOTEL', name: 'Hotel', glCode: '6420' },
  { code: 'TAXI', name: 'Taxi', glCode: '6430' },
  { code: 'FLIGHT', name: 'Flight', glCode: '6440' },
  { code: 'MILEAGE', name: 'Mileage', glCode: '6450' },
  { code: 'SUPPLIES', name: 'Office supplies', glCode: '6510' },
  { code: 'ALCOHOL', name: 'Alcohol', glCode: '6490' },
];

const rules = [
  { name: 'Daily meal limit', type: 'dailyLimit', severity: 'WARN', params: { category: 'MEALS', maxPerDay: 60 } },
  {
    name: 'Hotel nightly limit',
    type: 'nightlyLimit',
    severity: 'WARN',
    params: { category: 'HOTEL', maxPerNight: { HALIFAX: 200, TORONTO: 250 } },
  },
  { name: 'Receipt required', type: 'receiptRequired', severity: 'BLOCK', params: { over: 25, except: ['MILEAGE'] } },
  { name: 'No alcohol', type: 'blockedCategory', severity: 'BLOCK', params: { category: 'ALCOHOL' } },
  { name: 'Weekend reason', type: 'weekendReason', severity: 'BLOCK', params: {} },
  { name: 'Mileage rate', type: 'mileageRate', severity: 'BLOCK', params: { category: 'MILEAGE', ratePerKm: 0.7 } },
  { name: 'Submission window', type: 'submissionWindow', severity: 'BLOCK', params: { days: 60 } },
  { name: 'Possible duplicate', type: 'duplicateExpense', severity: 'WARN', params: {} },
];

// name, role, office, department, manager
const people = [
  ['Helen Marsh', 'MANAGER', 'TORONTO', 'Operations', 'Robert Lang'],
  ['Robert Lang', 'MANAGER', 'TORONTO', 'Finance', 'Helen Marsh'],
  ['Nadia Karim', 'MANAGER', 'HALIFAX', 'Sales', 'Helen Marsh'],
  ['Owen Fraser', 'MANAGER', 'HALIFAX', 'Operations', 'Helen Marsh'],
  ['Grace Liu', 'FINANCE', 'TORONTO', 'Finance', 'Robert Lang'],
  ['Daniel Osei', 'FINANCE', 'HALIFAX', 'Finance', 'Robert Lang'],
  ['Marie Leblanc', 'FINANCE', 'HALIFAX', 'Finance', 'Robert Lang'],
  ['Tom Becker', 'ADMIN', 'TORONTO', 'Operations', 'Helen Marsh'],
  ['Aisha Bello', 'EMPLOYEE', 'HALIFAX', 'Sales', 'Nadia Karim'],
  ['Liam Murphy', 'EMPLOYEE', 'HALIFAX', 'Sales', 'Nadia Karim'],
  ['Sofia Rossi', 'EMPLOYEE', 'TORONTO', 'Sales', 'Nadia Karim'],
  ['Kenji Mori', 'EMPLOYEE', 'TORONTO', 'Sales', 'Nadia Karim'],
  ['Emma Clarke', 'EMPLOYEE', 'HALIFAX', 'Sales', 'Nadia Karim'],
  ['Noah Singh', 'EMPLOYEE', 'TORONTO', 'Sales', 'Nadia Karim'],
  ['Chloe Martin', 'EMPLOYEE', 'HALIFAX', 'Operations', 'Owen Fraser'],
  ['Lucas Pereira', 'EMPLOYEE', 'HALIFAX', 'Operations', 'Owen Fraser'],
  ['Hannah Weiss', 'EMPLOYEE', 'TORONTO', 'Operations', 'Owen Fraser'],
  ['Omar Haddad', 'EMPLOYEE', 'TORONTO', 'Operations', 'Owen Fraser'],
  ['Julia Novak', 'EMPLOYEE', 'HALIFAX', 'Finance', 'Robert Lang'],
  ['Ethan Wood', 'EMPLOYEE', 'TORONTO', 'Finance', 'Robert Lang'],
];

const emailFor = (name) => `${name.split(' ')[0].toLowerCase()}@northlane.example`;

async function loadReference(db, passwordHash) {
  await db.department.createMany({ data: departments });
  await db.category.createMany({ data: categories });
  await db.rule.createMany({ data: rules });

  const departmentIds = Object.fromEntries(
    (await db.department.findMany()).map((department) => [department.name, department.id])
  );
  await db.user.createMany({
    data: people.map(([name, role, office, department]) => ({
      name,
      role,
      office,
      passwordHash,
      email: emailFor(name),
      departmentId: departmentIds[department],
    })),
  });
  const managers = [...new Set(people.map(([, , , , manager]) => manager))];
  for (const manager of managers) {
    const { id } = await db.user.findUnique({ where: { email: emailFor(manager) } });
    const team = people.filter((person) => person[4] === manager).map(([name]) => emailFor(name));
    await db.user.updateMany({ where: { email: { in: team } }, data: { managerId: id } });
  }
}

module.exports = { loadReference, emailFor };
