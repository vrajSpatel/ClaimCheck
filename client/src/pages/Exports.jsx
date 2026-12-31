import { api, openFile } from '../api';
import { money, time } from '../format';
import { ErrorText } from '../ui';
import { useLoad } from '../useLoad';

const amount = (cents) => (cents ? money(cents) : '');

export default function Exports() {
  const { data, error, setError, reload } = useLoad('/exports');
  if (!data) return <ErrorText>{error}</ErrorText>;

  const { pending, exports } = data;
  const total = (column) => pending.reduce((sum, line) => sum + line[column], 0);
  const claimCount = new Set(pending.map((line) => line.claimId)).size;

  const download = (id) => openFile(`/exports/${id}/csv`, `journal-${id}.csv`);

  async function run() {
    setError('');
    try {
      const { id } = await api.post('/exports');
      await download(id);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1>Export to accounting</h1>
          <p className="mt-1 text-muted">
            {claimCount} approved {claimCount === 1 ? 'claim' : 'claims'} ready. Each expense is a
            debit, and the amount owed to the employee is the matching credit.
          </p>
        </div>
        <button
          className="btn btn-primary whitespace-nowrap"
          disabled={claimCount === 0}
          onClick={run}
        >
          Export CSV
        </button>
      </div>
      <ErrorText>{error}</ErrorText>

      {exports.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-2">Past exports</h2>
          <div className="card">
            <table className="w-full">
              <tbody>
                {exports.map((item) => (
                  <tr key={item.id} className="first:border-t-0">
                    <td>{time(item.createdAt)}</td>
                    <td>{item.createdBy.name}</td>
                    <td>{item._count.claims} claims</td>
                    <td className="num">{money(item.totalCents)}</td>
                    <td className="text-right">
                      <button
                        className="text-brand hover:underline"
                        onClick={() => download(item.id)}
                      >
                        Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {pending.length > 0 && (
        <div className="card">
          <table className="w-full">
            <thead>
              <tr>
                <th>Claim</th>
                <th>GL code</th>
                <th>Cost centre</th>
                <th>Description</th>
                <th className="num">Debit</th>
                <th className="num">Credit</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-paper font-semibold">
                <td colSpan={4}>Total</td>
                <td className="num">{money(total('debitCents'))}</td>
                <td className="num">{money(total('creditCents'))}</td>
              </tr>
              {pending.map((line, index) => (
                <tr key={index}>
                  <td className="tabular-nums">{line.claimId}</td>
                  <td className="tabular-nums">{line.glCode}</td>
                  <td>{line.costCentre}</td>
                  <td>{line.description}</td>
                  <td className="num">{amount(line.debitCents)}</td>
                  <td className="num">{amount(line.creditCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
