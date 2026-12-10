import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4000);
const defaultDbPath = path.resolve(__dirname, '../data/kcon.sqlite');
const dbPath = process.env.KCON_DB_PATH || defaultDbPath;

const ctx = createApp({ dbPath, port });

const server = ctx.app.listen(port, '0.0.0.0', () => {
  console.log(`KCON backend listening on http://0.0.0.0:${port}`);
});

function shutdown(): void {
  server.close(() => {
    ctx.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
