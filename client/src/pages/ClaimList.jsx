import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { day, money } from '../format';
import { ErrorText, State } from '../ui';
import { useLoad } from '../useLoad';

function ClaimTable({ claims, showOwner }) {
  return (
    <div className="card">
      <table className="w-full">
        <thead>
          <tr>
            <th>#</th>
            <th>Claim</th>
            {showOwner && <th>Employee</th>}
            {showOwner && <th>Department</th>}
            <th>Status</th>
            <th>Since</th>
            <th>Policy flags</th>
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => (
            <tr key={claim.id}>
              <td className="text-muted tabular-nums">{claim.id}</td>
              <td>
                <Link className="font-medium text-brand hover:underline" to={`/claims/${claim.id}`}>
                  {claim.title}
                </Link>
              </td>
              {showOwner && <td>{claim.owner.name}</td>}
              {showOwner && <td>{claim.owner.department.name}</td>}
              <td>
                <State value={claim.state} />
              </td>
              <td className="whitespace-nowrap">{day(claim.stateSince)}</td>
              <td className={claim.flagCount ? 'text-warn' : 'text-muted'}>
                {claim.flagCount || 'None'}
              </td>
              <td className="num">{money(claim.totalCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NewClaim() {
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function create(event) {
    event.preventDefault();
    try {
      const claim = await api.post('/claims', { title });
      navigate(`/claims/${claim.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={create}>
      <div className="flex gap-2">
        <input
          className="field w-64"
          aria-label="Claim title"
          placeholder="What is it for?"
          required
          maxLength={100}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="btn btn-primary whitespace-nowrap">New claim</button>
      </div>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

export default function ClaimList({ view }) {
  const { data: claims, error } = useLoad(`/claims?view=${view}`);
  if (!claims) return <ErrorText>{error}</ErrorText>;

  if (view === 'mine') {
    return (
      <>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <h1>My claims</h1>
          <NewClaim />
        </div>
        {claims.length > 0 ? (
          <ClaimTable claims={claims} />
        ) : (
          <p className="text-muted">You have no claims yet. Give one a title to start.</p>
        )}
      </>
    );
  }

  const waiting = claims.filter((claim) => claim.needsMe);
  const rest = claims.filter((claim) => !claim.needsMe);
  return (
    <>
      <h1 className="mb-5">Review</h1>
      <h2 className="mb-2">Waiting for you ({waiting.length})</h2>
      {waiting.length > 0 ? (
        <ClaimTable claims={waiting} showOwner />
      ) : (
        <p className="text-muted">Nothing needs your review.</p>
      )}
      <h2 className="mt-8 mb-2">Other claims ({rest.length})</h2>
      {rest.length > 0 && <ClaimTable claims={rest} showOwner />}
    </>
  );
}
