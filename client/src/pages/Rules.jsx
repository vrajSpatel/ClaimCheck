import { useState } from 'react';
import { api } from '../api';
import { ErrorText, Field } from '../ui';
import { useLoad } from '../useLoad';

function RuleForm({ rule, types, onSave, onCancel }) {
  const [form, setForm] = useState({ ...rule, params: JSON.stringify(rule.params, null, 2) });
  const [error, setError] = useState('');
  const set = (fields) => setForm({ ...form, ...fields });

  function changeType(type) {
    const { example } = types.find((item) => item.type === type);
    set({ type, params: JSON.stringify(example, null, 2) });
  }

  async function submit(event) {
    event.preventDefault();
    let params;
    try {
      params = JSON.parse(form.params);
    } catch {
      return setError('The settings are not valid JSON');
    }
    try {
      await onSave({ ...form, params });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} className="card mb-6 grid gap-4 p-5 sm:grid-cols-2">
      <div className="space-y-4">
        <Field label="Name">
          <input
            className="field"
            required
            maxLength={60}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Field>
        <Field label="Type">
          <select
            className="field"
            disabled={Boolean(rule.id)}
            value={form.type}
            onChange={(e) => changeType(e.target.value)}
          >
            {types.map(({ type }) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </Field>
        <Field label="When broken">
          <select
            className="field"
            value={form.severity}
            onChange={(e) => set({ severity: e.target.value })}
          >
            <option value="WARN">Warn the employee</option>
            <option value="BLOCK">Block the claim</option>
          </select>
        </Field>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => set({ enabled: e.target.checked })}
          />
          Turned on
        </label>
      </div>
      <Field label="Settings (JSON)">
        <textarea
          className="field font-mono text-sm"
          rows={11}
          spellCheck={false}
          value={form.params}
          onChange={(e) => set({ params: e.target.value })}
        />
      </Field>
      <div className="sm:col-span-2">
        <ErrorText>{error}</ErrorText>
        <div className="flex gap-2">
          <button className="btn btn-primary">Save rule</button>
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

export default function Rules() {
  const { data, error, reload } = useLoad('/rules');
  const [editing, setEditing] = useState(null);

  if (!data) return <ErrorText>{error}</ErrorText>;
  const { rules, types } = data;

  async function save(rule) {
    if (rule.id) await api.put(`/rules/${rule.id}`, rule);
    else await api.post('/rules', rule);
    await reload();
    setEditing(null);
  }

  const startNew = () =>
    setEditing({
      name: '',
      type: types[0].type,
      params: types[0].example,
      severity: 'WARN',
      enabled: true,
    });

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <h1>Policy rules</h1>
        <button className="btn btn-primary" onClick={startNew}>
          Add rule
        </button>
      </div>
      {editing && (
        <RuleForm
          key={editing.id || 'new'}
          rule={editing}
          types={types}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
      <div className="card">
        <table className="w-full">
          <thead>
            <tr>
              <th>Rule</th>
              <th>Settings</th>
              <th>When broken</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id}>
                <td className="font-medium">{rule.name}</td>
                <td className="font-mono text-sm text-muted">{JSON.stringify(rule.params)}</td>
                <td className={rule.severity === 'BLOCK' ? 'text-block' : 'text-warn'}>
                  {rule.severity === 'BLOCK' ? 'Block' : 'Warn'}
                </td>
                <td>{rule.enabled ? 'On' : 'Off'}</td>
                <td className="text-right">
                  <button className="text-brand hover:underline" onClick={() => setEditing(rule)}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
