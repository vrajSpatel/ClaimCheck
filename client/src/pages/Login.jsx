import { useState } from 'react';
import { api } from '../api';
import { ErrorText, Field } from '../ui';

const demoAccounts = [
  ['Aisha', 'Employee'],
  ['Nadia', 'Manager'],
  ['Grace', 'Finance'],
  ['Daniel', 'Finance, second approver'],
  ['Tom', 'Admin'],
];

export default function Login({ onSignIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    try {
      onSignIn(await api.post('/login', { email, password }));
    } catch (err) {
      setError(err.message);
    }
  }

  function fill(name) {
    setEmail(`${name.toLowerCase()}@northlane.example`);
    setPassword('password123');
  }

  return (
    <main className="mx-auto max-w-sm px-6 py-20">
      <h1 className="text-brand">ClaimCheck</h1>
      <p className="mt-1 mb-6 text-muted">Expense claims for Northlane Supply</p>
      <form onSubmit={submit} className="card space-y-4 p-6">
        <Field label="Email">
          <input
            className="field"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password">
          <input
            className="field"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <ErrorText>{error}</ErrorText>
        <button className="btn btn-primary w-full">Sign in</button>
      </form>
      <h2 className="mt-8 mb-2">Demo accounts</h2>
      <ul>
        {demoAccounts.map(([name, role]) => (
          <li key={name}>
            <button className="py-1 text-brand hover:underline" onClick={() => fill(name)}>
              {name}
            </button>
            <span className="text-muted"> ({role})</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
