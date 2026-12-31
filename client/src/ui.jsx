import { label } from './format';

const stateColours = {
  APPROVED: 'bg-emerald-50 text-emerald-800',
  EXPORTED: 'bg-emerald-50 text-emerald-800',
  RETURNED: 'bg-amber-50 text-warn',
  REJECTED: 'bg-red-50 text-block',
  DRAFT: 'bg-stone-100 text-stone-700',
};

export function State({ value }) {
  const colour = stateColours[value] || 'bg-sky-50 text-sky-800';
  return (
    <span className={`rounded px-2 py-0.5 text-sm whitespace-nowrap ${colour}`}>{label(value)}</span>
  );
}

export function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="my-3 text-block">
      {children}
    </p>
  );
}

export function Field({ label: text, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm text-muted">{text}</span>
      {children}
    </label>
  );
}
