import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Suppress noisy, harmless Chromium extension message channel errors in the console
const isExtensionMessageError = (msg: string) => 
  msg && (
    msg.includes('A listener indicated an asynchronous response') ||
    msg.includes('message channel closed')
  );

window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && isExtensionMessageError(event.reason.message || String(event.reason))) {
    event.preventDefault();
    event.stopPropagation();
  }
});

window.addEventListener('error', (event) => {
  if (isExtensionMessageError(event.message || '')) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

