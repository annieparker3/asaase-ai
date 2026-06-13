
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { isAuthenticated, redirectToAuth } from './utils/auth';
import { isSupabaseConfigured } from './utils/supabase';

async function bootstrap() {
  if (!isSupabaseConfigured) {
    document.body.innerHTML = `
      <div style="font-family: system-ui; padding: 2rem; text-align: center; color: #fff; background: #050A1A; min-height: 100vh; display: flex; align-items: center; justify-content: center;">
        <div>
          <h1 style="margin-bottom: 1rem;">Configuration required</h1>
          <p style="color: #8BA3C7;">Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and restart the dev server.</p>
        </div>
      </div>
    `;
    return;
  }

  const authed = await isAuthenticated();
  if (!authed) {
    redirectToAuth();
    return;
  }

  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error("Could not find root element to mount to");
  }

  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

bootstrap();
