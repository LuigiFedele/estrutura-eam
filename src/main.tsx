import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startNavigation } from './components/navigation';
import { trackViewport } from './components/viewport';
import { startAutosave } from './storage/autosave';
import './styles.css';

startAutosave();
startNavigation();
trackViewport();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
