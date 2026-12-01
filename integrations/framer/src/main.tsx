import 'framer-plugin/framer.css';
import './app.css';

import { framer } from 'framer-plugin';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app.tsx';

framer.showUI({
  position: 'top right',
  width: 280,
  height: 470,
  resizable: false,
});

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element not found');
}
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
