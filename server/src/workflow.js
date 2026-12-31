const { HttpError } = require('./errors');

const isOwner = (user, claim) => user.id === claim.ownerId;
const isManager = (user, claim) => user.id === claim.owner.managerId && !isOwner(user, claim);
const isFinance = (user, claim) => user.role === 'FINANCE' && !isOwner(user, claim);
const isSecondApprover = (user, claim) =>
  isFinance(user, claim) && user.id !== claim.firstApproverId;

const secondApprovalCents = () => Number(process.env.SECOND_APPROVAL_LIMIT || 2000) * 100;

const sendBack = (by) => ({
  return: { to: 'RETURNED', by, needsComment: true },
  reject: { to: 'REJECTED', by, needsComment: true },
});

// state -> action -> where it goes and who may do it
const transitions = {
  DRAFT: { submit: { to: 'SUBMITTED', by: isOwner } },
  RETURNED: { submit: { to: 'SUBMITTED', by: isOwner } },
  SUBMITTED: { start: { to: 'MANAGER_REVIEW', by: isManager } },
  MANAGER_REVIEW: {
    approve: { to: 'FINANCE_REVIEW', by: isManager },
    ...sendBack(isManager),
  },
  FINANCE_REVIEW: {
    approve: {
      to: (claim) => (claim.totalCents > secondApprovalCents() ? 'SECOND_REVIEW' : 'APPROVED'),
      by: isFinance,
    },
    ...sendBack(isFinance),
  },
  SECOND_REVIEW: {
    approve: { to: 'APPROVED', by: isSecondApprover },
    ...sendBack(isSecondApprover),
  },
  APPROVED: { export: { to: 'EXPORTED', by: (user) => user.role === 'FINANCE' } },
  EXPORTED: {},
  REJECTED: {},
};

const pastTense = {
  submit: 'submitted',
  start: 'reviewed',
  approve: 'approved',
  return: 'returned',
  reject: 'rejected',
  export: 'exported',
};

const stateLabel = (state) => state.toLowerCase().replace('_', ' ');

const canEdit = (user, claim) =>
  isOwner(user, claim) && ['DRAFT', 'RETURNED'].includes(claim.state);

const allowedActions = (user, claim) =>
  Object.keys(transitions[claim.state]).filter((action) =>
    transitions[claim.state][action].by(user, claim)
  );

function nextState(claim, action, user, comment) {
  const transition = transitions[claim.state][action];
  if (!transition) {
    throw new HttpError(409, `A ${stateLabel(claim.state)} claim cannot be ${pastTense[action]}`);
  }
  if (!transition.by(user, claim)) throw new HttpError(403, "You can't do this on this claim");
  if (transition.needsComment && !comment?.trim()) {
    throw new HttpError(400, 'Add a comment so the employee knows why');
  }
  return typeof transition.to === 'function' ? transition.to(claim) : transition.to;
}

// Moves the claim and writes the audit log together. `tx` is a Prisma transaction.
async function moveClaim(tx, claim, action, user, { comment, data } = {}) {
  const toState = nextState(claim, action, user, comment);
  const now = new Date();

  // Matching on the old state stops two reviewers acting on the same claim at once
  const { count } = await tx.claim.updateMany({
    where: { id: claim.id, state: claim.state },
    data: { ...data, state: toState, stateSince: now },
  });
  if (count === 0) throw new HttpError(409, 'Someone else just updated this claim');

  await tx.auditLog.create({
    data: {
      claimId: claim.id,
      actorId: user.id,
      fromState: claim.state,
      toState,
      comment: comment?.trim() || null,
      createdAt: now,
    },
  });
  return toState;
}

module.exports = { transitions, canEdit, allowedActions, nextState, moveClaim };
