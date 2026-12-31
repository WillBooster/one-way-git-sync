import fs from 'node:fs';
import path from 'node:path';

import { parseOrExit } from '@willbooster/args';

import { checkDestination } from './destination.js';
import { logger } from './logger.js';
import { options } from './options.js';
import { sync } from './sync.js';

const args = parseOrExit({ name: 'one-way-git-sync', version: getVersion(), options, check: checkDestination });
logger.level = args.verbose ? 'trace' : 'info';

// Neither handler throws, because `sync` still has to remove the clone.
process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  // The reader has closed the pipe on purpose, e.g., by quitting a pager.
  if (error.code === 'EPIPE') return;

  // The output is all that a dry run is for, while the exit code of a sync tells whether it pushed.
  if (args.dry) process.exitCode = 1;
  process.stderr.write(`Failed to write the output: ${error.message}\n`);
});
process.stderr.on('error', () => {});

await sync(args);

function getVersion(): string {
  let packageJsonDir = path.dirname(new URL(import.meta.url).pathname);
  while (!fs.existsSync(path.join(packageJsonDir, 'package.json'))) {
    packageJsonDir = path.dirname(packageJsonDir);
  }
  const packageJson = JSON.parse(fs.readFileSync(path.join(packageJsonDir, 'package.json'), 'utf8')) as {
    version: string;
  };
  return packageJson.version;
}
