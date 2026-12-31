import { Link } from 'react-router-dom';
import { label, money } from '../format';
import { ErrorText, State } from '../ui';
import { useLoad } from '../useLoad';

const sum = (values) => values.reduce((total, value) => total + value, 0);

function SpendTable({ spend }) {
  const departments = Object.keys(spend).sort();
  const categories = [...new Set(departments.flatMap((name) => Object.keys(spend[name])))].sort();

  return (
    <div className="card">
      <table className="w-full">
        <thead>
          <tr>
            <th>Department</th>
            {categories.map((category) => (
              <th key={category} className="num">
                {category}
              </th>
            ))}
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {departments.map((name) => (
            <tr key={name}>
              <td className="font-medium">{name}</td>
              {categories.map((category) => (
                <td key={category} className="num">
                  {money(spend[name][category] || 0)}
                </td>
              ))}
              <td className="num font-semibold">{money(sum(Object.values(spend[name])))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Bars({ rows }) {
  const max = Math.max(...rows.map((row) => row.value));
  return (
    <ul className="card space-y-3 p-5">
      {rows.map(({ name, value, text }) => (
        <li key={name}>
          <div className="mb-1 flex justify-between">
            <span>{name}</span>
            <span className="tabular-nums">{text}</span>
          </div>
          <div className="h-2 rounded-r bg-brand" style={{ width: `${(value / max) * 100 || 0}%` }} />
        </li>
      ))}
    </ul>
  );
}

export default function Reports() {
  const { data, error } = useLoad('/reports');
  if (!data) return <ErrorText>{error}</ErrorText>;
  const { spend, stages, flags, waiting } = data;

  return (
    <>
      <h1 className="mb-5">Reports</h1>
      <h2 className="mb-2">Approved spend by department and category</h2>
      <SpendTable spend={spend} />

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-2">Average time in each stage</h2>
          <Bars
            rows={stages.map(({ state, days }) => ({
              name: label(state),
              value: days || 0,
              text: days === null ? 'No data' : `${days.toFixed(1)} days`,
            }))}
          />
        </section>
        <section>
          <h2 className="mb-2">Most common policy flags</h2>
          <Bars rows={flags.map(({ rule, count }) => ({ name: rule, value: count, text: count }))} />
        </section>
      </div>

      <h2 className="mt-8 mb-2">Waiting longer than 5 days ({waiting.length})</h2>
      <div className="card">
        <table className="w-full">
          <tbody>
            {waiting.map((claim) => (
              <tr key={claim.id} className="first:border-t-0">
                <td>
                  <Link className="font-medium text-brand hover:underline" to={`/claims/${claim.id}`}>
                    #{claim.id} {claim.title}
                  </Link>
                </td>
                <td>{claim.owner}</td>
                <td>
                  <State value={claim.state} />
                </td>
                <td>{claim.days} days</td>
                <td className="num">{money(claim.totalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
