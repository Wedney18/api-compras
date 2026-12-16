import app from './app.js';
import { seedDatabase } from './seed.js';
import { log } from '../utils/logger.js';

const port = Number(process.env.PORT || 3000);
seedDatabase();

const server = app.listen(port, () => {
  log('server', 'server.started', { port });
});

server.on('error', (error) => {
  log('server', 'server.failed_to_start', { error: error.message });
  process.exitCode = 1;
});
