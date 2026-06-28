// main.jsx
// Ponto de entrada da aplicação React: monta o componente <App />
// dentro da <div id="root"> definida no index.html

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
