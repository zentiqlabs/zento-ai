import React from 'react';
import { createRoot } from 'react-dom/client';
import './main.css';
import App from './App';

const container = document.getElementById('zento-ai-app');

if (container) {
  createRoot(container).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
