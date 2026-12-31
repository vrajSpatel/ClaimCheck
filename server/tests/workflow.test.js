const { transitions, nextState, allowedActions, canEdit } = require('../src/workflow');

const users = {
  owner: { id: 1, role: 'EMPLOYEE' },
  manager: { id: 2, role: 'MANAGER' },
  otherManager: { id: 3, role: 'MANAGER' },
  finance: { id: 4, role: 'FINANCE' },
  finance2: { id: 5, role: 'FINANCE' },
  admin: { id: 6, role: 'ADMIN' },
};

const claimIn = (state, fields = {}) => ({
  state,
  ownerId: 1,
  owner: { managerId: 2 },
  totalCents: 10000,
  firstApproverId: null,
  ...fields,
});

// Every allowed move. Anything not listed here must be refused.
const allowed = {
  DRAFT: { submit: { owner: 'SUBMITTED' } },
  RETURNED: { submit: { owner: 'SUBMITTED' } },
  SUBMITTED: { start: { manager: 'MANAGER_REVIEW' } },
  MANAGER_REVIEW: {
    approve: { manager: 'FINANCE_REVIEW' },
    return: { manager: 'RETURNED' },
    reject: { manager: 'REJECTED' },
  },
  FINANCE_REVIEW: {
    approve: { finance: 'APPROVED', finance2: 'APPROVED' },
    return: { finance: 'RETURNED', finance2: 'RETURNED' },
    reject: { finance: 'REJECTED', finance2: 'REJECTED' },
  },
  SECOND_REVIEW: {
    approve: { finance2: 'APPROVED' },
    return: { finance2: 'RETURNED' },
    reject: { finance2: 'REJECTED' },
  },
  APPROVED: { export: { finance: 'EXPORTED', finance2: 'EXPORTED' } },
};

const actions = ['submit', 'start', 'approve', 'return', 'reject', 'export'];
const cases = Object.keys(transitions).flatMap((state) =>
  actions.flatMap((action) =>
    Object.keys(users).map((who) => [who, action, state, allowed[state]?.[action]?.[who]])
  )
);

test.each(cases)('%s doing %s on %s gives %s', (who, action, state, expected) => {
  const claim = claimIn(state, { firstApproverId: state === 'SECOND_REVIEW' ? 4 : null });
  const move = () => nextState(claim, action, users[who], 'comment');
  if (expected) expect(move()).toBe(expected);
  else expect(move).toThrow();
});

test('second review starts one cent above the limit', () => {
  const approve = (totalCents) =>
    nextState(claimIn('FINANCE_REVIEW', { totalCents }), 'approve', users.finance);
  expect(approve(200000)).toBe('APPROVED');
  expect(approve(200001)).toBe('SECOND_REVIEW');
});

test('nobody reviews their own claim', () => {
  const ownManager = claimIn('MANAGER_REVIEW', { ownerId: 2 });
  const ownFinance = claimIn('FINANCE_REVIEW', { ownerId: 4 });
  expect(allowedActions(users.manager, ownManager)).toEqual([]);
  expect(allowedActions(users.finance, ownFinance)).toEqual([]);
});

test('return and reject need a comment', () => {
  const claim = claimIn('MANAGER_REVIEW');
  expect(() => nextState(claim, 'return', users.manager, '  ')).toThrow('Add a comment');
  expect(() => nextState(claim, 'reject', users.manager)).toThrow('Add a comment');
});

test('only the owner edits, and only drafts and returned claims', () => {
  const editable = Object.keys(transitions).filter((state) => canEdit(users.owner, claimIn(state)));
  expect(editable).toEqual(['DRAFT', 'RETURNED']);
  expect(canEdit(users.manager, claimIn('DRAFT'))).toBe(false);
});
