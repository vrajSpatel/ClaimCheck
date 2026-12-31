import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { api, hasToken, setToken } from './api';
import { label } from './format';
import ClaimList from './pages/ClaimList';
import ClaimPage from './pages/ClaimPage';
import Exports from './pages/Exports';
import Login from './pages/Login';
import Reports from './pages/Reports';
import Rules from './pages/Rules';

const links = [
  { to: '/claims', text: 'My claims' },
  { to: '/review', text: 'Review', roles: ['MANAGER', 'FINANCE', 'ADMIN'] },
  { to: '/export', text: 'Export', roles: ['FINANCE'] },
  { to: '/reports', text: 'Reports', roles: ['FINANCE', 'ADMIN'] },
  { to: '/rules', text: 'Policy rules', roles: ['ADMIN'] },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasToken);
  const navigate = useNavigate();

  useEffect(() => {
    if (!hasToken()) return;
    api
      .get('/me')
      .then(setUser, () => {})
      .finally(() => setLoading(false));
  }, []);

  function signIn({ token, user }) {
    setToken(token);
    setUser(user);
  }

  function signOut() {
    setToken(null);
    setUser(null);
    navigate('/');
  }

  if (loading) return null;
  if (!user) return <Login onSignIn={signIn} />;

  const allowed = links.filter(({ roles }) => !roles || roles.includes(user.role));
  const home = user.role === 'EMPLOYEE' ? '/claims' : '/review';
  const can = (path) => allowed.some(({ to }) => to === path);

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
          <span className="text-lg font-semibold text-brand">ClaimCheck</span>
          <nav className="order-last flex w-full flex-wrap gap-1 sm:order-none sm:w-auto sm:flex-1">
            {allowed.map(({ to, text }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `rounded px-3 py-1.5 ${isActive ? 'bg-paper font-medium' : 'text-muted hover:text-ink'}`
                }
              >
                {text}
              </NavLink>
            ))}
          </nav>
          <span className="text-sm text-muted">
            {user.name}, {label(user.role)}
          </span>
          <button className="btn" onClick={signOut}>
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Routes>
          <Route path="/claims" element={<ClaimList key="mine" view="mine" />} />
          <Route path="/claims/:id" element={<ClaimPage />} />
          {can('/review') && <Route path="/review" element={<ClaimList key="team" view="team" />} />}
          {can('/export') && <Route path="/export" element={<Exports />} />}
          {can('/reports') && <Route path="/reports" element={<Reports />} />}
          {can('/rules') && <Route path="/rules" element={<Rules />} />}
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      </main>
    </>
  );
}
