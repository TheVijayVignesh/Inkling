export default function Welcome({ account }) {
  return (
    <section role="status">
      <h2>Welcome, {account.displayName}!</h2>
      <p>Account #{account.id} is ready. Check your email to confirm it.</p>
    </section>
  );
}
