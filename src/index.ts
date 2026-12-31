import fs from 'node:fs';
import path from 'node:path';

import { parseOrExit } from '@willbooster/args';

import { checkDestination } from './destination.js';
import { logger } from './logger.js';
import { options } from './options.js';
import { sync } from './sync.js';

const args = parseOrExit({ name: 'one-way-git-sync', version: getVersion(), options, check: checkDestination });
logger.level = args.verbose ? 'trace' : 'info';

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
