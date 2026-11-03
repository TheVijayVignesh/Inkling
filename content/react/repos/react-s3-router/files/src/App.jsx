import { lazy } from 'react';
import Layout from './Layout';
import Home from './pages/Home';
import Projects from './pages/Projects';
import { RouterProvider } from './router/RouterContext';
import Routes from './router/Routes';

// The project and settings pages are only needed once visited, so they load on demand.
const ProjectPage = lazy(() => import('./pages/ProjectPage'));
const Settings = lazy(() => import('./pages/Settings'));

const ROUTES = [
  { path: '/', component: Home },
  { path: '/projects', component: Projects },
  { path: '/projects/:id', component: ProjectPage },
  { path: '/settings', component: Settings },
];

export default function App({ initialUrl = '/' }) {
  return (
    <RouterProvider initialUrl={initialUrl}>
      <Layout>
        <Routes routes={ROUTES} />
      </Layout>
    </RouterProvider>
  );
}
