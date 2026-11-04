export default function ProgressBar({ done, total, percent }) {
  return (
    <div className="progress">
      <progress max={Math.max(total, 1)} value={done} aria-label="Checklist progress" />
      <span>
        {done} of {total} done ({percent}%)
      </span>
    </div>
  );
}
