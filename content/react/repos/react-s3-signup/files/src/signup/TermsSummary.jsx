const POINTS = [
  'We use your email only to confirm the account and to reset the password.',
  'You can delete the account at any time from the settings page.',
  'We do not share your details with other companies.',
];

/** A short plain-language version of the terms, folded away until asked for. */
export default function TermsSummary() {
  return (
    <details>
      <summary>What am I accepting?</summary>
      <ul>
        {POINTS.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </details>
  );
}
