import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Checklist from './Checklist';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Checklist />
  </StrictMode>,
);
