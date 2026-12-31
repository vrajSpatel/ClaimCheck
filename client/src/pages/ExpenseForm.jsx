import { useState } from 'react';
import { ErrorText, Field } from '../ui';
import { useLoad } from '../useLoad';

const empty = {
  categoryId: '',
  date: '',
  vendor: '',
  amount: '',
  city: 'HALIFAX',
  nights: '1',
  km: '',
  reason: '',
};

const fromExpense = (expense) => ({
  categoryId: String(expense.categoryId),
  date: expense.date.slice(0, 10),
  vendor: expense.vendor,
  amount: (expense.amountCents / 100).toFixed(2),
  city: expense.city || empty.city,
  nights: String(expense.nights || empty.nights),
  km: String(expense.km || ''),
  reason: expense.reason || '',
});

export default function ExpenseForm({ expense, onSave, onCancel }) {
  const { data: categories } = useLoad('/categories');
  const [form, setForm] = useState(expense ? fromExpense(expense) : empty);
  const [error, setError] = useState('');

  if (!categories) return null;
  const code = categories.find((category) => category.id === Number(form.categoryId))?.code;

  const input = (name) => ({
    className: 'field',
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    try {
      await onSave({
        categoryId: Number(form.categoryId),
        date: form.date,
        vendor: form.vendor,
        amountCents: Math.round(Number(form.amount) * 100),
        reason: form.reason || null,
        city: code === 'HOTEL' ? form.city : null,
        nights: code === 'HOTEL' ? Number(form.nights) : null,
        km: code === 'MILEAGE' ? Number(form.km) : null,
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} className="card mt-4 p-5">
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Category">
          <select {...input('categoryId')} required>
            <option value="">Choose</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" required {...input('date')} />
        </Field>
        <Field label="Paid to">
          <input required maxLength={100} {...input('vendor')} />
        </Field>
        <Field label="Amount ($)">
          <input type="number" step="0.01" min="0.01" required {...input('amount')} />
        </Field>
        {code === 'HOTEL' && (
          <>
            <Field label="City">
              <select {...input('city')}>
                <option value="HALIFAX">Halifax</option>
                <option value="TORONTO">Toronto</option>
              </select>
            </Field>
            <Field label="Nights">
              <input type="number" min="1" required {...input('nights')} />
            </Field>
          </>
        )}
        {code === 'MILEAGE' && (
          <Field label="Distance (km)">
            <input type="number" step="0.1" min="0.1" required {...input('km')} />
          </Field>
        )}
        <Field label="Reason (needed for weekends)" className="sm:col-span-2">
          <input maxLength={300} {...input('reason')} />
        </Field>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="mt-4 flex gap-2">
        <button className="btn btn-primary">{expense ? 'Save expense' : 'Add expense'}</button>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
