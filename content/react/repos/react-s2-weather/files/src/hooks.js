import { useEffect, useState } from 'react';
import { getCurrent, getOutlook } from './weatherApi';

/** Current conditions for one city: { status: 'loading' | 'ready' | 'error', data?, message? }. */
export function useCurrent(city) {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let ignore = false;
    setState({ status: 'loading' });
    getCurrent(city).then(
      (data) => {
        if (!ignore) setState({ status: 'ready', data });
      },
      (error) => {
        if (!ignore) setState({ status: 'error', message: error.message });
      },
    );
    return () => {
      ignore = true;
    };
  }, [city]);

  return state;
}

/** The outlook for one city: the days to show, or the reason there are none. */
export function useOutlook(city, options) {
  const [days, setDays] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    getOutlook(city, options).then(
      (result) => {
        if (ignore) return;
        setDays(result);
        setError(null);
      },
      (failure) => {
        if (!ignore) setError(failure.message);
      },
    );
    return () => {
      ignore = true;
    };
  }, [city, options]);

  return { days, error };
}
