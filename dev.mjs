import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const api = spawn(process.execPath, ['server.mjs'], { cwd: root, stdio: 'inherit' });
const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { cwd: root, stdio: 'inherit' });
let stopping = false;

function stop(signal) {
  if (stopping) return;
  stopping = true;
  api.kill(signal);
  vite.kill(signal);
}

process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));

for (const child of [api, vite]) {
  child.on('error', (error) => {
    console.error(error);
    process.exitCode = 1;
    stop('SIGTERM');
  });
  child.on('exit', (code) => {
    if (!stopping) {
      process.exitCode = code || 0;
      stop('SIGTERM');
    }
  });
}
