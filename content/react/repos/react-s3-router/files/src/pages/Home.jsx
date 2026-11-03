import Link from '../router/Link';

export default function Home() {
  return (
    <section>
      <h1>Welcome back</h1>
      <p>
        Pick up where you left off in <Link to="/projects">your projects</Link>.
      </p>
    </section>
  );
}
