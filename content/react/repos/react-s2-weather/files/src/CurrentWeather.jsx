import { useCurrent } from './hooks';
import { comfortLabel, formatTemp } from './units';

export default function CurrentWeather({ city, unit }) {
  const state = useCurrent(city);

  if (state.status === 'loading') return <p role="status">Loading {city}…</p>;
  if (state.status === 'error') return <p role="alert">{state.message}</p>;

  const { tempC, condition, humidity } = state.data;
  return (
    <section aria-label="Current weather">
      <h2>{city} now</h2>
      <p className="temp">{formatTemp(tempC, unit)}</p>
      <p>
        {condition}, {humidity}% humidity
      </p>
      <p className="comfort">{comfortLabel(tempC)}</p>
    </section>
  );
}
