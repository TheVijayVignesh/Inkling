/** The finished focus sessions of this visit, oldest first. */
export default function SessionLog({ entries }) {
  if (entries.length === 0) return <p className="empty">No sessions finished yet.</p>;

  return (
    <ol className="log" aria-label="Finished sessions">
      {entries.map((entry) => (
        <li key={entry.id}>
          #{entry.id} {entry.task}
        </li>
      ))}
    </ol>
  );
}
