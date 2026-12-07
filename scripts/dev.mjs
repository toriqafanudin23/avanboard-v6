// Jalankan web (5173) dan api (3001) bersamaan. Alternatif: `vercel dev`.
import { spawn } from 'node:child_process';

const procs = ['@avanboard/web', '@avanboard/api'].map((ws) =>
  spawn('npm', ['run', 'dev', '-w', ws], { stdio: 'inherit', shell: process.platform === 'win32' }),
);

const stop = () => procs.forEach((p) => p.kill());
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
procs.forEach((p) => p.on('exit', (code) => { if (code) { stop(); process.exit(code); } }));
