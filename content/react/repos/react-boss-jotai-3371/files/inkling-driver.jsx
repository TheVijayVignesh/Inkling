// Inkling's own driver, not upstream code. A connection atom starts as 'checking' and, the moment anything subscribes
// to it, its onMount checks the connection and sets it synchronously. A derived label atom combines it with the user's
// name. The header and the footer both read the label: once mounted, both should say the same thing.
import React from 'react';
import { Provider, useAtomValue } from './src/react';
import { atom, createStore } from './src/vanilla';

// The browser frame has no Node `process`; jotai's internals read `process.env.NODE_ENV` when a store is built and
// used, after this line has run. Inkling's own shim, not part of the snapshot's library code.
globalThis.process ??= { env: { NODE_ENV: 'development' } };

const connectionAtom = atom('checking');
connectionAtom.onMount = (set) => set('online');
const userAtom = atom('Ada');
const labelAtom = atom((get) => `${get(userAtom)} is ${get(connectionAtom)}`);

const store = createStore();

function StatusLine({ place }) {
  const label = useAtomValue(labelAtom);
  return (
    <p>
      {place}: {label}
    </p>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <StatusLine place="Header" />
      <StatusLine place="Footer" />
    </Provider>
  );
}
