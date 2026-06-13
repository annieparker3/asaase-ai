import type { Plugin } from 'vite';
import { addToWaitlist, readJsonBody, sendJson } from './waitlist';

export function waitlistApiPlugin(env: Record<string, string> = {}): Plugin {
  return {
    name: 'waitlist-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url !== '/api/waitlist') return next();

        if (req.method === 'GET') {
          sendJson(res, 200, { status: 'ok', storage: env.SUPABASE_URL ? 'supabase' : 'local' });
          return;
        }

        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method not allowed.' });
          return;
        }

        try {
          const raw = await readJsonBody(req);
          const { email } = JSON.parse(raw || '{}');
          const result = await addToWaitlist(email, {
            supabaseUrl: env.SUPABASE_URL,
            supabaseKey: env.SUPABASE_SERVICE_ROLE_KEY,
          });

          if (!result.ok) {
            sendJson(res, 400, { error: result.error });
            return;
          }

          sendJson(res, 200, {
            message: result.duplicate
              ? "You're already on the waitlist!"
              : "You're on the list! We'll notify you at launch.",
            duplicate: !!result.duplicate,
          });
        } catch {
          sendJson(res, 500, { error: 'Something went wrong. Please try again.' });
        }
      });
    },
  };
}
