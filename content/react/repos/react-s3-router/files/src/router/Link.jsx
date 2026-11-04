import { useRouter } from './RouterContext';
import { parseUrl } from './match';

/** A link that changes the router's location instead of loading a page. */
export default function Link({ to, children, ...rest }) {
  const { location, navigate } = useRouter();
  const current = parseUrl(to).pathname === location.pathname;

  function handleClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    navigate(to);
  }

  return (
    <a href={to} aria-current={current ? 'page' : undefined} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
