/** One dot per focus session in the current round; the filled ones are done. */
export default function SessionDots({ completed, cycles }) {
  // Keep the round full while its long break is running: 4 done of 4, not 0 of 4.
  const filled = completed === 0 ? 0 : ((completed - 1) % cycles) + 1;

  return (
    <div className="dots">
      <ol aria-label="Sessions in this round" style={{ display: 'flex', gap: 6, listStyle: 'none', padding: 0 }}>
        {Array.from({ length: cycles }, (_, i) => (
          <li
            key={i}
            className={i < filled ? 'dot dot-done' : 'dot'}
            style={{ width: 12, height: 12, borderRadius: 6, background: i < filled ? '#d9480f' : '#ced4da' }}
          />
        ))}
      </ol>
      <span>
        {filled} / {cycles}
      </span>
    </div>
  );
}
