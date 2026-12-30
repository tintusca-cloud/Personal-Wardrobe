import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './styles/index.css';
import App from './App';
import { seedIfEmpty } from './db/seed';
import { DataProvider } from './db/hooks';
import { initPWA } from './lib/pwa';
import { currentLang } from './lib/i18n';

initPWA();
document.documentElement.lang = currentLang();
seedIfEmpty().then(() => {
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode><HashRouter><DataProvider><App /></DataProvider></HashRouter></React.StrictMode>,
  );
});
