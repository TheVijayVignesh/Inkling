import { useState } from 'react';
import { findProject } from '../data/projects';
import { useParams } from '../router/Routes';

const TABS = ['overview', 'tasks'];

export default function ProjectPage() {
  const { id } = useParams();
  const [tab, setTab] = useState('overview');
  const project = findProject(id);

  if (!project) throw new Error(`Project ${id} not found`);

  return (
    <section>
      <h1>{project.name}</h1>
      <div role="group" aria-label="Sections">
        {TABS.map((name) => (
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>
      {tab === 'overview' ? (
        <p>
          {project.tasks.length} open tasks{project.archived && ', archived'}.
        </p>
      ) : (
        <ul>
          {project.tasks.map((task) => (
            <li key={task}>{task}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
