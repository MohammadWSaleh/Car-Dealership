import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './i18n/index.js';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import './index.css';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import { CompareProvider } from './components/compare.jsx';
import { ToastProvider } from './components/ui.jsx';

const qc = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: 45_000 } } });
createRoot(document.getElementById('root')).render(
  <React.StrictMode><QueryClientProvider client={qc}><BrowserRouter><AuthProvider><ToastProvider><CompareProvider><App /></CompareProvider></ToastProvider></AuthProvider></BrowserRouter></QueryClientProvider></React.StrictMode>);
