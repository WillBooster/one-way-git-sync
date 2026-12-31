import fs from 'node:fs/promises';
import path from 'node:path';

import { TEMP_DIR } from './constants.js';

export function createRepoDir(): Promise<string> {
  return fs.mkdtemp(path.join(TEMP_DIR, 'repo-'));
}

/** Git reads this file besides `~/.gitconfig`, so the developer's configuration stays as it is. simple-git drops `GIT_*`. */
export async function setUpGit(): Promise<void> {
  const configHome = path.join(TEMP_DIR, 'config');
  await fs.mkdir(path.join(configHome, 'git'), { recursive: true });
  await fs.writeFile(
    path.join(configHome, 'git', 'config'),
    '[user]\n\tname = WillBooster Bot\n\temail = bot@willbooster.com\n'
  );
  process.env.XDG_CONFIG_HOME = configHome;
}
