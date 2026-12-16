import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, '..');
const envPath = path.join(projectDirectory, '.env');
const reportDirectory = path.join(scriptDirectory, 'reports');
const scriptPath = path.join(scriptDirectory, 'api-performance.js');

async function runK6(baseUrl) {
  return new Promise((resolve, reject) => {
    const child = spawn('k6', ['run', scriptPath], {
      env: { ...process.env, K6_BASE_URL: baseUrl },
      stdio: 'inherit'
    });

    child.once('error', (error) => {
      if (error.code === 'ENOENT') {
        reject(new Error('k6 was not found on PATH. Install k6 before running this test.'));
      } else {
        reject(error);
      }
    });
    child.once('close', (code) => resolve(code === null ? 1 : code));
  });
}

async function closeServer(server) {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
}

async function main() {
  const envResult = dotenv.config({ path: envPath });
  if (envResult.error && envResult.error.code !== 'ENOENT') throw envResult.error;

  for (const name of ['TEST_USER_EMAIL', 'TEST_USER_PASSWORD', 'TEST_REGISTER_PASSWORD']) {
    if (!process.env[name]) {
      throw new Error(`Configure ${name} in the project .env file before running performance tests.`);
    }
  }

  await mkdir(reportDirectory, { recursive: true });

  const [{ default: app }, { seedDatabase }] = await Promise.all([
    import('../src/server/app.js'),
    import('../src/server/seed.js')
  ]);
  seedDatabase();

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') {
    await closeServer(server);
    throw new Error('The isolated API server did not expose a TCP port.');
  }

  const baseUrl = `http://127.0.0.1:${address.port}`;
  console.log(`Running k6 against an isolated API at ${baseUrl}`);

  try {
    process.exitCode = await runK6(baseUrl);
  } finally {
    await closeServer(server);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
