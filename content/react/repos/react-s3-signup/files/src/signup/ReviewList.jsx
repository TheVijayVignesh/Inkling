/** The values the learner entered, read back before the account is created. */
export default function ReviewList({ values }) {
  const rows = [
    ['Email', values.email.trim()],
    ['Password', '•'.repeat(values.password.length)],
    ['Name', values.displayName.trim()],
    ['Country', values.country],
  ];
  if (values.referral.trim() !== '') rows.push(['Referral', values.referral.trim().toUpperCase()]);

  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
