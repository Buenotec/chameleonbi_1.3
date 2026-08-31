import path from 'path';
import { pathToFileURL } from 'url';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { saveWorkspacePlugin } from './vite-plugin-save-workspace';

function netlifyFunctionsPlugin(): Plugin {
  return {
    name: 'netlify-functions-plugin',
    configureServer(server) {
      server.middlewares.use(async (reqMsg, res, next) => {
        const url = reqMsg.url || '';

        if (url.startsWith('/.netlify/functions/projetos') || url.startsWith('/api/projetos')) {
          try {
            const projetosPath = path.resolve(__dirname, 'netlify/functions/projetos.js');
            const fileUrl = pathToFileURL(projetosPath).href + `?t=${Date.now()}`;
            const fnMod = await import(fileUrl);
            const handler = fnMod.handler || fnMod.default?.handler;
            const parsedUrl = new URL(url, 'http://localhost:3000');
            const queryParams: Record<string, string> = {};
            parsedUrl.searchParams.forEach((v, k) => { queryParams[k] = v; });

            const event = {
              path: url,
              headers: reqMsg.headers,
              queryStringParameters: queryParams
            };

            const result = await handler(event, {});
            res.statusCode = result.statusCode || 200;
            res.setHeader('Content-Type', 'application/json');
            if (result.headers) {
              for (const [k, v] of Object.entries(result.headers)) {
                res.setHeader(k, v as string);
              }
            }
            res.end(typeof result.body === 'string' ? result.body : JSON.stringify(result.body));
            return;
          } catch (err) {
            console.error('[Netlify Functions Dev Plugin] Erro projetos:', err);
          }
        }

        if (url.startsWith('/.netlify/functions/metricas') || url.startsWith('/api/metricas')) {
          try {
            const metricasPath = path.resolve(__dirname, 'netlify/functions/metricas.js');
            const fileUrl = pathToFileURL(metricasPath).href + `?t=${Date.now()}`;
            const fnMod = await import(fileUrl);
            const handler = fnMod.handler || fnMod.default?.handler;
            const parsedUrl = new URL(url, 'http://localhost:3000');
            const queryParams: Record<string, string> = {};
            parsedUrl.searchParams.forEach((v, k) => { queryParams[k] = v; });

            const event = {
              path: url,
              headers: reqMsg.headers,
              queryStringParameters: queryParams
            };

            const result = await handler(event, {});
            res.statusCode = result.statusCode || 200;
            res.setHeader('Content-Type', 'application/json');
            if (result.headers) {
              for (const [k, v] of Object.entries(result.headers)) {
                res.setHeader(k, v as string);
              }
            }
            res.end(typeof result.body === 'string' ? result.body : JSON.stringify(result.body));
            return;
          } catch (err) {
            console.error('[Netlify Functions Dev Plugin] Erro metricas:', err);
          }
        }

        next();
      });
    }
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      base: '/',
      server: {
        port: 3000,
        host: '0.0.0.0',
        watch: {
          ignored: ['**/constants.ts']
        }
      },
      plugins: [react(), tailwindcss(), saveWorkspacePlugin(), netlifyFunctionsPlugin()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY || ''),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || '')
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
