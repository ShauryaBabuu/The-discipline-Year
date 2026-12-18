import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDisciplineServer } from './app.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const isProd = process.env.NODE_ENV === 'production';

const dbPath =
  process.env.DISCIPLINE_DB_PATH?.trim() ||
  (isProd ? '/var/data/discipline.sqlite' : path.join(rootDir, 'data', 'discipline.sqlite'));

const staticDir = path.join(rootDir, 'dist');
const port = Number(process.env.PORT ?? 3001);
const sessionSecret = process.env.DISCIPLINE_SESSION_SECRET?.trim() || undefined;

if (isProd && !sessionSecret) {
  console.warn(
    '[WARN] DISCIPLINE_SESSION_SECRET is not set. Sessions will reset on server restart.'
  );
}

const { server, db } = createDisciplineServer({
  dbPath,
  staticDir,
  sessionSecret,
});

server.on('error', (err) => {
  console.error('[SERVER ERROR]', err);
  process.exit(1);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`THE DISCIPLINE YEAR server listening on port ${port}`);
  console.log(`Database path: ${dbPath}`);
});

function shutdown(signal: string): void {
  console.log(`Received ${signal}. Closing server and SQLite database...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // Ignore close errors during shutdown
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
