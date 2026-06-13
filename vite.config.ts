import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { waitlistApiPlugin } from './server/waitlistPlugin';
import { geminiApiPlugin } from './server/geminiPlugin';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      plugins: [
        waitlistApiPlugin(env),
        geminiApiPlugin(env),
        VitePWA({
          registerType: 'autoUpdate',
          injectRegister: 'script',
          includeAssets: ['earth-ai-logo.png', 'app-icon.png'],
          manifest: {
            name: 'Earth AI — AI Brain Studio',
            short_name: 'Earth AI',
            description: 'Your customizable AI brain — instant, context-aware answers powered by Gemini.',
            theme_color: '#050A1A',
            background_color: '#050A1A',
            display: 'standalone',
            orientation: 'portrait-primary',
            scope: '/',
            start_url: '/',
            categories: ['productivity', 'utilities'],
            icons: [
              {
                src: '/earth-ai-logo.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: '/earth-ai-logo.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: '/app-icon.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
              },
            ],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
            navigateFallbackDenylist: [/^\/api\//],
          },
          devOptions: {
            enabled: true,
          },
        }),
      ],
      build: {
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
            app: path.resolve(__dirname, 'app.html'),
            auth: path.resolve(__dirname, 'auth.html'),
          }
        }
      }
    };
});
