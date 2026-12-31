import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, openFile } from '../api';
import { day, label, money, time } from '../format';
import { ErrorText, State } from '../ui';
import { useLoad } from '../useLoad';
import ExpenseForm from './ExpenseForm';

const actionText = {
  start: 'Start review',
  approve: 'Approve',
  return: 'Return to employee',
  reject: 'Reject',
};

function details({ city, nights, km, reason }) {
  return [
    city && `${label(city)}, ${nights} ${nights === 1 ? 'night' : 'nights'}`,
    km && `${km} km`,
    reason,
  ]
    .filter(Boolean)
    .join('. ');
}

function Problems({ checks }) {
  return checks.map(({ ruleId, rule, result, message }) => (
    <p key={ruleId} className={`mt-1 text-sm ${result === 'block' ? 'text-block' : 'text-warn'}`}>
      <strong className="font-semibold">
        {result === 'block' ? 'Blocked' : 'Warning'}: {rule}.
      </strong>{' '}
      {message}
    </p>
  ));
}

function Receipt({ url, expense, canEdit, onUpload }) {
  return (
    <div className="flex flex-col items-start gap-1 text-sm">
      {expense.receiptName && (
        <button className="text-left text-brand hover:underline" onClick={() => openFile(url)}>
          {expense.receiptName}
        </button>
      )}
      {!expense.receiptName && !canEdit && <span className="text-muted">None</span>}
      {canEdit && (
        <label className="cursor-pointer text-muted underline focus-within:outline-2">
          {expense.receiptName ? 'Replace' : 'Attach receipt'}
          <input
            type="file"
            className="sr-only"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={(e) => e.target.files[0] && onUpload(e.target.files[0])}
          />
        </label>
      )}
    </div>
  );
}

function ReviewPanel({ actions, onAction }) {
  const [comment, setComment] = useState('');
  return (
    <section className="card mt-6 p-5">
      <h2 className="mb-3">Your decision</h2>
      {actions.includes('return') && (
        <textarea
          className="field mb-3"
          rows={2}
          maxLength={500}
          aria-label="Comment"
          placeholder="Comment, needed to return or reject"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      )}
      <div className="flex gap-2">
        {actions.map((action) => (
          <button
            key={action}
            className={`btn ${['start', 'approve'].includes(action) ? 'btn-primary' : ''}`}
            onClick={() => onAction(action, comment)}
          >
            {actionText[action]}
          </button>
        ))}
      </div>
    </section>
  );
}

function History({ logs }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2">History</h2>
      <ol className="card divide-y divide-line">
        {logs.map((log) => (
          <li key={log.id} className="px-4 py-3">
            <span className="font-medium">{log.actor.name}</span> moved it from{' '}
            {label(log.fromState)} to {label(log.toState)}
            <span className="float-right text-sm text-muted">{time(log.createdAt)}</span>
            {log.comment && <p className="mt-1 text-muted">{log.comment}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function ClaimPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const url = `/claims/${id}`;
  const { data: claim, setData: setClaim, error, setError } = useLoad(url);
  // null when closed, {} for a new expense, or the expense being edited
  const [editing, setEditing] = useState(null);

  if (!claim) return <ErrorText>{error}</ErrorText>;

  async function run(request) {
    setError('');
    try {
      setClaim(await request);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveExpense(body) {
    setClaim(
      editing.id
        ? await api.put(`${url}/expenses/${editing.id}`, body)
        : await api.post(`${url}/expenses`, body)
    );
    setEditing(null);
  }

  function attach(expenseId, file) {
    const body = new FormData();
    body.append('receipt', file);
    run(api.post(`${url}/expenses/${expenseId}/receipt`, body));
  }

  async function removeClaim() {
    if (!window.confirm('Delete this draft?')) return;
    await api.delete(url);
    navigate('/claims');
  }

  const problems = claim.checks.filter((check) => check.result !== 'pass');

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1>{claim.title}</h1>
          <p className="mt-1 text-muted">
            Claim #{claim.id}, {claim.owner.name}, {claim.owner.department.name} (
            {claim.owner.department.costCentre})
          </p>
        </div>
        <div className="sm:text-right">
          <p className="mb-1 text-2xl font-semibold tabular-nums">{money(claim.totalCents)}</p>
          <State value={claim.state} />
        </div>
      </div>

      <div className="card">
        <table className="w-full">
          <thead>
            <tr>
              <th>Date</th>
              <th>Expense</th>
              <th>Receipt</th>
              <th className="num">Amount</th>
              {claim.canEdit && <th />}
            </tr>
          </thead>
          <tbody>
            {claim.expenses.map((expense) => (
              <tr key={expense.id}>
                <td className="whitespace-nowrap">{day(expense.date)}</td>
                <td>
                  <span className="font-medium">{expense.category.name}</span>, {expense.vendor}
                  <p className="text-sm text-muted">{details(expense)}</p>
                  <Problems checks={problems.filter((check) => check.expenseId === expense.id)} />
                </td>
                <td>
                  <Receipt
                    url={`${url}/expenses/${expense.id}/receipt`}
                    expense={expense}
                    canEdit={claim.canEdit}
                    onUpload={(file) => attach(expense.id, file)}
                  />
                </td>
                <td className="num">{money(expense.amountCents)}</td>
                {claim.canEdit && (
                  <td className="text-right text-sm whitespace-nowrap">
                    <button
                      className="mr-3 text-brand hover:underline"
                      onClick={() => setEditing(expense)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-block hover:underline"
                      onClick={() => run(api.delete(`${url}/expenses/${expense.id}`))}
                    >
                      Remove
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {claim.expenses.length === 0 && (
          <p className="border-t border-line px-4 py-6 text-muted">No expenses yet.</p>
        )}
      </div>

      {editing && (
        <ExpenseForm
          key={editing.id || 'new'}
          expense={editing.id ? editing : null}
          onSave={saveExpense}
          onCancel={() => setEditing(null)}
        />
      )}
      <ErrorText>{error}</ErrorText>

      {claim.canEdit && !editing && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn" onClick={() => setEditing({})}>
            Add expense
          </button>
          <button
            className="btn btn-primary"
            disabled={claim.expenses.length === 0}
            onClick={() => run(api.post(`${url}/submit`))}
          >
            Submit claim
          </button>
          {claim.state === 'DRAFT' && (
            <button className="btn" onClick={removeClaim}>
              Delete draft
            </button>
          )}
        </div>
      )}

      {claim.actions.some((action) => action !== 'submit') && (
        <ReviewPanel
          key={claim.state}
          actions={claim.actions}
          onAction={(action, comment) => run(api.post(`${url}/review`, { action, comment }))}
        />
      )}
      {claim.auditLogs.length > 0 && <History logs={claim.auditLogs} />}
    </>
  );
}
