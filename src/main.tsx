import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import './styles/global.css'
import { Logger } from './utils/Logger.ts'

// Intercept unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  Logger.fatal('Unhandled Promise Rejection', { reason: event.reason });
});

window.addEventListener('error', (event) => {
  Logger.fatal('Global Unhandled Error', { message: event.message, filename: event.filename, lineno: event.lineno });
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
