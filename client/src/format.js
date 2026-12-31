export const money = (cents) =>
  (cents / 100).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });

// Expense dates have no time, so they must not shift with the reader's time zone
export const day = (date) =>
  new Date(date).toLocaleDateString('en-CA', { dateStyle: 'medium', timeZone: 'UTC' });

export const time = (date) =>
  new Date(date).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' });

export const label = (value) => {
  const text = value.toLowerCase().replace('_', ' ');
  return text[0].toUpperCase() + text.slice(1);
};
