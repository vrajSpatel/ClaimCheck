import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export function useLoad(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(
    () => api.get(url).then(setData, (err) => setError(err.message)),
    [url]
  );
  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, error, setError, reload };
}
