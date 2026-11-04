import { useMemo } from 'react';
import { useOutlook } from './hooks';
import { formatTemp } from './units';

export default function Outlook({ city, unit, days = 3 }) {
  const options = { days };
  const { days: forecast, error } = useOutlook(city, options);

  const rows = useMemo(
    () => (forecast ?? []).map((entry) => `${entry.day}: ${formatTemp(entry.highC, unit)} / ${formatTemp(entry.lowC, unit)}`),
    [forecast, unit],
  );

  if (error) return <p role="alert">Outlook unavailable: {error}</p>;
  if (forecast === null) return <p role="status">Loading outlook…</p>;

  return (
    <section aria-label="Outlook">
      <h2>Next {days} days</h2>
      <ul>
        {rows.map((row) => (
          <li key={row}>{row}</li>
        ))}
      </ul>
    </section>
  );
}
