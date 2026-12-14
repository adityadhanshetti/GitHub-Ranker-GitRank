import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { ensureAchievements } from './services/achievements/index.js';
import { normalizeExistingUsers } from './utils/migrate.js';
import { startJobs } from './jobs/index.js';
import { logger } from './utils/logger.js';

const { usingMemory } = await connectDB();
await ensureAchievements();
await normalizeExistingUsers();
if (usingMemory) {
  const { seed } = await import('./utils/seed.js');
  await seed();
}
if (!env.disableJobs) startJobs();

const server = createApp().listen(env.port, () => {
  logger.info(`API listening on http://localhost:${env.port} (${env.demoAuth ? 'demo auth' : 'Clerk auth'})`);
});

const shutdown = async () => { server.close(); await disconnectDB(); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
