import { spawn } from 'node:child_process';

const mode = process.argv[2] === 'start' ? 'start' : 'dev';
const child = spawn(
  process.execPath,
  ['./node_modules/next/dist/bin/next', mode, '-p', '3001'],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NEXT_DIST_DIR: '.next-kitchen',
      KITCHEN_MODE: '1',
    },
  }
);

child.on('exit', (code) => process.exit(code ?? 0));
