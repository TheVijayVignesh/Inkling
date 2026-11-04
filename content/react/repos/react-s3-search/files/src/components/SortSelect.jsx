import { SORTS } from '../api/searchApi';

export default function SortSelect({ value, onChange }) {
  return (
    <label>
      Sort by{' '}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.entries(SORTS).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
