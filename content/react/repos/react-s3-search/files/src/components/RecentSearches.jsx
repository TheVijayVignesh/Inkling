export default function RecentSearches({ terms, onPick }) {
  if (terms.length === 0) return null;

  return (
    <div className="recent">
      <span>Recent:</span>
      <ul aria-label="Recent searches">
        {terms.map((term) => (
          <li key={term}>
            <button onClick={() => onPick(term)}>{term}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
