import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { enableOffline, installed, requestPersistence } from './src/offline';

const root = document.getElementById('root')!;
const viewport = window.visualViewport;
function fit() {
  if (!viewport || viewport.scale !== 1) return;
  root.style.height = viewport.height + 'px';
  root.style.top = viewport.offsetTop + 'px';
}
fit();
viewport?.addEventListener('resize', fit);
viewport?.addEventListener('scroll', fit);
window.addEventListener('pageshow', fit);
createRoot(root).render(<App />);
void enableOffline();
if (installed()) void requestPersistence();
