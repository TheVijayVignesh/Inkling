export default function SearchBox({ value, onChange }) {
  return (
    <div role="search">
      <input
        type="search"
        aria-label="Search books"
        placeholder="Title or author"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button disabled={value === ''} onClick={() => onChange('')}>
        Clear
      </button>
    </div>
  );
}
