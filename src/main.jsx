import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { hydrateAllTelemetryAndSeasons } from './services/telemetryStorageService';

// Auto-hidratação inicial ultra-robusta de ritmo e temporadas salvas
hydrateAllTelemetryAndSeasons();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

