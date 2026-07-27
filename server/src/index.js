import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
import { migrate, db } from './db.js';
import { events } from './routes/events.js';
import { metrics } from './routes/metrics.js';
import { governance } from './routes/governance.js';
import { routing } from './routes/routing.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
migrate();

const app = express();
app.use(cors());
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req, res) => {
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM events').get();
  res.json({ status: 'ok', events: c, time: new Date().toISOString() });
});

app.use('/api/events', events);
app.use('/api/metrics', metrics);
app.use('/api/governance', governance);
app.use('/api/routing', routing);

// Serve the built client in production if it exists.
const clientDist = join(__dirname, '..', '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(join(clientDist, 'index.html'));
  });
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`TokenOps API listening on http://localhost:${PORT}`);
});
