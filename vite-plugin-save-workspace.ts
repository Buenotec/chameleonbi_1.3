import fs from 'fs';
import path from 'path';
import { Plugin } from 'vite';

export function saveWorkspacePlugin(): Plugin {
  const snapshotPath = path.resolve(process.cwd(), 'public/bi_state_snapshot.json');
  const publicDir = path.resolve(process.cwd(), 'public');

  const getSnapshot = () => {
    try {
      if (fs.existsSync(snapshotPath)) {
        const raw = fs.readFileSync(snapshotPath, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('[saveWorkspacePlugin] Read snapshot warning:', e);
    }
    return { config: null, reports: [], users: [], savedAt: new Date().toISOString() };
  };

  const saveSnapshot = (snapshot: any) => {
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2), 'utf-8');
  };

  return {
    name: 'save-workspace-plugin',
    handleHotUpdate({ file }) {
      if (file.includes('constants.ts') || file.includes('bi_state_snapshot.json')) {
        return [];
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/api/__dev_state' && req.method === 'GET') {
          try {
            const currentSnapshot = getSnapshot();
            res.setHeader('Content-Type', 'application/json');
            res.statusCode = 200;
            res.end(JSON.stringify(currentSnapshot));
            return;
          } catch (e: any) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: e.message }));
            return;
          }
        }

        if (req.url === '/api/__dev_save' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => body += chunk.toString());
          req.on('end', () => {
            try {
              const payload = JSON.parse(body);
              const snapshot = getSnapshot();
              const nowIso = new Date().toISOString();

              if (payload.type === 'reports') {
                snapshot.reports = payload.data;
              } else if (payload.type === 'users') {
                snapshot.users = payload.data;
              } else if (payload.type === 'config') {
                snapshot.config = payload.data;
              } else if (payload.type === 'hub_projetos') {
                snapshot.hub_projetos = payload.data;
              } else if (payload.type === 'all') {
                if (payload.data.config !== undefined) snapshot.config = payload.data.config;
                if (payload.data.reports !== undefined) snapshot.reports = payload.data.reports;
                if (payload.data.users !== undefined) snapshot.users = payload.data.users;
                if (payload.data.hub_projetos !== undefined) snapshot.hub_projetos = payload.data.hub_projetos;
                if (payload.data.customDefaultUrls !== undefined) snapshot.customDefaultUrls = payload.data.customDefaultUrls;
                if (payload.data.hub_roleta_config !== undefined) snapshot.hub_roleta_config = payload.data.hub_roleta_config;
              }
              snapshot.savedAt = nowIso;
              snapshot.version = "1.2";
              snapshot.systemSync = "100% DYNAMIC AUTO-SAVE";
              saveSnapshot(snapshot);

              res.setHeader('Content-Type', 'application/json');
              res.statusCode = 200;
              res.end(JSON.stringify({ success: true, savedAt: nowIso }));
            } catch (e: any) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: e.message }));
            }
          });
        } else {
          next();
        }
      });
    }
  };
}

