import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './app/routes.tsx';
import '@fontsource-variable/hanken-grotesk';
import './app/base.css';
import './identity/fonts.css';
import { start } from './show/live.ts';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </StrictMode>,
);

// The engine starts in its own thread, so it does not hold up the first frame.
start();
