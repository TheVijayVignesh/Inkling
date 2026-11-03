import { PROJECTS } from './data/projects';
import Link from './router/Link';
import { useRouter } from './router/RouterContext';

export default function Layout({ children }) {
  const { go, canGoBack, canGoForward } = useRouter();

  return (
    <div className="layout">
      <header>
        <nav aria-label="Main">
          <Link to="/">Home</Link> <Link to="/projects">Projects</Link> <Link to="/settings">Settings</Link>
        </nav>
        <button disabled={!canGoBack} onClick={() => go(-1)}>
          Back
        </button>
        <button disabled={!canGoForward} onClick={() => go(1)}>
          Forward
        </button>
      </header>
      <aside aria-label="Quick links">
        <h2>Recent</h2>
        <ul>
          {PROJECTS.slice(0, 3).map((project) => (
            <li key={project.id}>
              <Link to={`/projects/${project.id}`}>{`Open ${project.name}`}</Link>
            </li>
          ))}
        </ul>
      </aside>
      <main>{children}</main>
    </div>
  );
}
