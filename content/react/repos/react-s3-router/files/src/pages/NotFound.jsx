import Link from '../router/Link';
import { useRouter } from '../router/RouterContext';

export default function NotFound() {
  const { location } = useRouter();

  return (
    <section>
      <h1>Page not found</h1>
      <p>There is no page at {location.pathname}.</p>
      <Link to="/">Go home</Link>
    </section>
  );
}
