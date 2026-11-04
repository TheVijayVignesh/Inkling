import { useState } from 'react';
import { PROJECTS } from '../data/projects';
import Link from '../router/Link';
import { useRouter } from '../router/RouterContext';

export default function Projects() {
  const { location, navigate } = useRouter();
  const [jump, setJump] = useState('');
  const showArchived = location.query.archived === '1';
  const shown = showArchived ? PROJECTS : PROJECTS.filter((project) => !project.archived);

  function handleJump(event) {
    event.preventDefault();
    if (jump.trim() !== '') navigate(`/projects/${encodeURIComponent(jump.trim())}`);
  }

  return (
    <section>
      <h1>Projects</h1>
      <p>
        {shown.length} shown.{' '}
        {showArchived ? <Link to="/projects">Hide archived</Link> : <Link to="/projects?archived=1">Show archived</Link>}
      </p>
      <form onSubmit={handleJump}>
        <label>
          Go to project number <input aria-label="Project number" value={jump} onChange={(event) => setJump(event.target.value)} />
        </label>
        <button type="submit">Go</button>
      </form>
      <ul>
        {shown.map((project) => (
          <li key={project.id}>
            <Link to={`/projects/${project.id}`}>{project.name}</Link>
            {project.archived && ' (archived)'}
          </li>
        ))}
      </ul>
    </section>
  );
}
