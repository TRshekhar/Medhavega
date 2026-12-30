'use strict';

const http = require('node:http');
const { env } = require('./config/env');
const { pool, query } = require('./db/pool');
const { createApp } = require('./app');
const { initSockets } = require('./sockets');
const { manager } = require('./sockets/contestManager');
const { startMaintenance } = require('./jobs/maintenance');
const metrics = require('./metrics');
const { lanAddress } = require('./utils/lan');

async function main() {
  // ---- 1. the database must be reachable and migrated ------------------------
  try {
    await query('SELECT 1');
  } catch (err) {
    console.error(`Cannot reach the database (${err.message}). Check DATABASE_URL in your .env file.`);
    process.exit(1);
  }
  const { rows } = await query("SELECT to_regclass('public.password_resets') AS t");
  if (!rows[0].t) {
    console.error('The database is missing the Medhavega tables. Run:  npm run migrate');
    process.exit(1);
  }

  // ---- 2. one HTTP server shared by Express (REST + static pages) and Socket.io ----
  let io = null;
  const liveStats = () => manager.liveStats(io);
  const server = http.createServer(createApp({ liveStats }));
  io = initSockets(server);

  // Contests left "live" by a crash can never continue.
  if (env.CANCEL_ORPHAN_CONTESTS_ON_BOOT) {
    const cancelled = await manager.cancelOrphans();
    if (cancelled) console.log(`Marked ${cancelled} unfinished contest(s) from the previous run as cancelled`);
  }
  startMaintenance();
  metrics.start({ liveStats });

  server.listen(env.PORT, env.HOST, () => {
    // Everything printed here is read from the running server and the settings, nothing is fixed text.
    const { address, port } = server.address();
    const everywhere = address === '0.0.0.0' || address === '::';     // listening on every network interface
    const lan = everywhere ? lanAddress() : null;
    const lines = [`Medhavega backend running (${env.NODE_ENV})`];
    lines.push(everywhere ? `  Local:    http://localhost:${port}` : `  Address:  http://${address.includes(':') ? `[${address}]` : address}:${port}`);
    if (lan) lines.push(`  Network:  http://${lan}:${port}   (phones on the same Wi-Fi join at /join/<CODE>)`);
    lines.push(`  Images:   ${{ r2: `R2 bucket ${env.R2_BUCKET}`, imagekit: 'ImageKit', local: 'local folder' }[env.IMAGE_STORAGE]}`);
    console.log(lines.join('\n'));
  });
  server.on('error', (err) => {
    console.error(err.code === 'EADDRINUSE' ? `Port ${env.PORT} is already in use` : err.message);
    process.exit(1);
  });

  // ---- 3. graceful shutdown: finish live contests so scores and results are saved ----
  let closing = false;
  async function shutdown(signal) {
    if (closing) return;
    closing = true;
    console.log(`${signal} received, shutting down ...`);
    const force = setTimeout(() => {
      console.error('Shutdown took too long, forcing exit');
      process.exit(1);
    }, 10_000);
    force.unref();

    try {
      await manager.shutdown();                     // ends every open contest and saves it
      await metrics.stop();                         // writes the last minute of metrics
      await new Promise((resolve) => io.close(resolve)); // closes sockets and the HTTP server
      await pool.end();
      process.exit(0);
    } catch (err) {
      console.error('Error during shutdown:', err.message);
      process.exit(1);
    }
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => console.error('[unhandledRejection]', reason));
  process.on('uncaughtException', (err) => {
    console.error('[uncaughtException]', err);
    shutdown('uncaughtException');
  });
}

main().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
