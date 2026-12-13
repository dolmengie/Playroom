import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css';
import './responsive.css';
import './family-theme.css';
import './fullscreen.css';
import './show-polish.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
