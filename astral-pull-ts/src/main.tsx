import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/pixel.css';
import { applyReduceMotion, getReduceMotion } from './engine/uiPrefs';
import App from './App.tsx';

applyReduceMotion(getReduceMotion());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// PWA : service worker (production uniquement)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(() => {});
  });
}
