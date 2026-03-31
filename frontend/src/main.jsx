import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import App from './App.jsx';
import './index.css';

// ─────────────────────────────────────────────
// Set API base URL from environment variable
// Dev: empty (Vite proxy handles /api → localhost:5000)
// Prod: VITE_API_URL = https://your-backend.railway.app
// ─────────────────────────────────────────────
if (import.meta.env.VITE_API_URL) {
  axios.defaults.baseURL = import.meta.env.VITE_API_URL;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
