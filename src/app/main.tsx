import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/patrick-hand/400.css';
import '@fontsource/gochi-hand/400.css';
import '@fontsource/permanent-marker/400.css';
import '@/app/styles/tokens.css';
import '@/app/styles/doodle.css';
import { App } from '@/app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
