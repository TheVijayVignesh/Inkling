import { Suspense, createContext, useContext } from 'react';
import NotFound from '../pages/NotFound';
import ErrorBoundary from './ErrorBoundary';
import { useRouter } from './RouterContext';
import { matchPath } from './match';

const ParamsContext = createContext({});

/** The parameters of the route that matched, such as { id: "2" } for /projects/:id. */
export const useParams = () => useContext(ParamsContext);

/** Renders the first route whose path fits the current location, or the not-found page. */
export default function Routes({ routes }) {
  const { location } = useRouter();

  for (const route of routes) {
    const params = matchPath(route.path, location.pathname);
    if (params === null) continue;
    const Page = route.component;
    return (
      <ParamsContext value={params}>
        <ErrorBoundary key={route.path}>
          <Suspense fallback={<p role="status">Loading page…</p>}>
            <Page />
          </Suspense>
        </ErrorBoundary>
      </ParamsContext>
    );
  }

  return <NotFound />;
}
