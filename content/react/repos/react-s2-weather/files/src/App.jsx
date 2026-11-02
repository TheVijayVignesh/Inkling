import { useState } from 'react';
import CurrentWeather from './CurrentWeather';
import Outlook from './Outlook';
import { UNITS } from './units';
import { CITIES } from './weatherApi';

export default function App() {
  const [city, setCity] = useState(CITIES[0]);
  const [unit, setUnit] = useState('C');

  return (
    <main className="weather">
      <h1>Weather</h1>
      <label>
        City{' '}
        <select value={city} onChange={(event) => setCity(event.target.value)}>
          {CITIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <div role="group" aria-label="Unit">
        {UNITS.map((name) => (
          <button key={name} aria-pressed={unit === name} onClick={() => setUnit(name)}>
            °{name}
          </button>
        ))}
      </div>
      <CurrentWeather city={city} unit={unit} />
      <Outlook city={city} unit={unit} />
    </main>
  );
}
