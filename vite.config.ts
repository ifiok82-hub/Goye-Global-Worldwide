import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

function gasvPreviewAndSecurityPlugin(): Plugin {
  return {
    name: 'gasv-preview-and-security',
    closeBundle() {
      const protectedDistDir = path.resolve(__dirname, 'dist', 'downloads');
      if (fs.existsSync(protectedDistDir)) {
        fs.rmSync(protectedDistDir, { recursive: true, force: true });
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const reqPath = (req.url || '/').split('?')[0];

        if (reqPath === '/pi-app-validation.txt') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Cache-Control', 'no-store');
          res.end('piappstudio-QVT1FNbDcNvVGzNMN-1f2LWG9MHQ5pUr');
          return;
        }

        if (reqPath.startsWith('/downloads/')) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Forbidden: Verified Pi receipt required via /api/pi?action=download');
          return;
        }

        if (reqPath === '/api/pi') {
          try {
            const mod = await server.ssrLoadModule('/api/pi.ts');
            const expressLikeRes: any = {
              statusCode: 200,
              setHeader(k: string, v: string) {
                res.setHeader(k, v);
                return this;
              },
              status(code: number) {
                res.statusCode = code;
                return this;
              },
              json(payload: any) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(JSON.stringify(payload));
                return this;
              },
              send(payload: any) {
                res.end(payload);
                return this;
              },
              end(payload?: any) {
                res.end(payload);
                return this;
              },
            };
            await mod.default(req, expressLikeRes);
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: err?.message || 'Dev API error' }));
          }
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), gasvPreviewAndSecurityPlugin()],
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: false,
  },
});
