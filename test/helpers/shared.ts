import fs from 'node:fs/promises';
import path from 'node:path';

import { TEMP_DIR } from './constants.js';

export function createRepoDir(): Promise<string> {
  return fs.mkdtemp(path.join(TEMP_DIR, 'repo-'));
}

/** The child processes inherit the identity, so the developer's Git configuration stays as it is. */
export function setUpGit(): void {
  for (const role of ['AUTHOR', 'COMMITTER']) {
    process.env[`GIT_${role}_NAME`] = 'WillBooster Bot';
    process.env[`GIT_${role}_EMAIL`] = 'bot@willbooster.com';
  }
}
