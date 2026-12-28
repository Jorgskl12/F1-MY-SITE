import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { defineConfig } from 'vite';

function telemetryAutosavePlugin() {
  return {
    name: 'telemetry-autosave-plugin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method === 'POST' && req.url === '/api/telemetry/save') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const payload = JSON.parse(body);
              const { year, gpId, sessionType, analysis, seasonData } = payload;

              const telemetryDir = path.resolve(__dirname, 'public/data/telemetry');
              if (!fs.existsSync(telemetryDir)) {
                fs.mkdirSync(telemetryDir, { recursive: true });
              }

              // 1. Salva arquivo individual otimizado de telemetria (minificado para economizar disco)
              const sType = String(sessionType || 'race').toLowerCase();
              const fileName = `telemetry_${year}_gp${gpId}_${sType}.json`;
              const filePath = path.join(telemetryDir, fileName);
              fs.writeFileSync(filePath, JSON.stringify(analysis), 'utf-8');

              // 2. Atualiza manifesto geral de telemetrias
              const manifestPath = path.join(telemetryDir, 'manifest.json');
              let manifest = {};
              if (fs.existsSync(manifestPath)) {
                try {
                  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
                } catch (e) {}
              }
              const key = `${year}_${gpId}_${sType}`;
              manifest[key] = {
                year,
                gpId,
                sessionType: sType,
                trackName: analysis.gpName || analysis.targetTrackName,
                winner: analysis.winner?.driverName || analysis.drivers?.[0]?.name,
                totalLaps: analysis.totalLapsRecorded || analysis.stats?.totalLapsRecorded || 0,
                savedAt: new Date().toISOString(),
                file: `/data/telemetry/${fileName}`,
              };
              fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf-8');

              // 3. Atualiza arquivo de temporada Sxx.js em disco se fornecido (compacto)
              if (seasonData) {
                const seasonShort = String(year).slice(-2);
                const seasonFilePath = path.resolve(__dirname, `public/seasons/S${seasonShort}.js`);
                if (fs.existsSync(seasonFilePath)) {
                  const content = `// Temporada Oficial ${year} - Atualizado automaticamente via Autosave\nif (!window.F1_DB) window.F1_DB = {};\nwindow.F1_DB[${year}] = ${JSON.stringify(seasonData)};\n`;
                  fs.writeFileSync(seasonFilePath, content, 'utf-8');
                }
              }

              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, file: `/data/telemetry/${fileName}` }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        if (req.method === 'POST' && req.url === '/api/telemetry/delete') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const { year, gpId, sessionType } = JSON.parse(body);
              const telemetryDir = path.resolve(__dirname, 'public/data/telemetry');
              const sType = String(sessionType || 'race').toLowerCase();
              const fileName = `telemetry_${year}_gp${gpId}_${sType}.json`;
              const filePath = path.join(telemetryDir, fileName);
              if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

              const manifestPath = path.join(telemetryDir, 'manifest.json');
              if (fs.existsSync(manifestPath)) {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
                delete manifest[`${year}_${gpId}_${sType}`];
                fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf-8');
              }

              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        if (req.method === 'POST' && req.url === '/api/telemetry/reset') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const payload = body ? JSON.parse(body) : {};
              const targetYear = payload.year ? Number(payload.year) : null;
              const telemetryDir = path.resolve(__dirname, 'public/data/telemetry');
              const manifestPath = path.join(telemetryDir, 'manifest.json');

              if (fs.existsSync(telemetryDir)) {
                const files = fs.readdirSync(telemetryDir);
                for (const f of files) {
                  if (!f.startsWith('telemetry_') || !f.endsWith('.json')) continue;
                  if (!targetYear || f.startsWith(`telemetry_${targetYear}_`)) {
                    fs.unlinkSync(path.join(telemetryDir, f));
                  }
                }
              }

              if (fs.existsSync(manifestPath)) {
                if (!targetYear) {
                  fs.writeFileSync(manifestPath, '{}', 'utf-8');
                } else {
                  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
                  for (const k of Object.keys(manifest)) {
                    if (manifest[k]?.year === targetYear || k.startsWith(`${targetYear}_`)) {
                      delete manifest[k];
                    }
                  }
                  fs.writeFileSync(manifestPath, JSON.stringify(manifest), 'utf-8');
                }
              }

              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }

        if (req.method === 'GET' && req.url === '/api/telemetry/manifest') {
          const manifestPath = path.resolve(__dirname, 'public/data/telemetry/manifest.json');
          if (fs.existsSync(manifestPath)) {
            res.setHeader('Content-Type', 'application/json');
            res.end(fs.readFileSync(manifestPath, 'utf-8'));
          } else {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({}));
          }
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig(() => {
  return {
    base: '/F1-MY-SITE/',
    plugins: [react(), tailwindcss(), telemetryAutosavePlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      strictPort: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: {
        ignored: ['**/public/data/telemetry/**', '**/public/seasons/**'],
      },
    },
  };
});
