import child_process from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

import { simpleGit } from 'simple-git';
import { beforeEach, expect, test } from 'vitest';

import { LOCAL_DEST_DIR, LOCAL_SRC_DIR, REMOTE_DEST_DIR, REMOTE_SRC_DIR, TEMP_DIR } from '../helpers/constants.js';
import { setUpGit } from '../helpers/shared.js';

const CLI_PATH = path.resolve('src/index.ts');
const CLONES_DIR = path.join('node_modules', '.temp', 'sync-git-repo');
const TOKEN_URL = 'https://x-access-token:dummy-token@localhost:1/repo.git';

beforeEach(async () => {
  await fs.rm(TEMP_DIR, { force: true, recursive: true });
  await setUpGit();
  for (const [remoteDir, localDir, branch] of [
    [REMOTE_DEST_DIR, LOCAL_DEST_DIR, 'develop'],
    [REMOTE_SRC_DIR, LOCAL_SRC_DIR, 'main'],
  ] as const) {
    await fs.mkdir(remoteDir, { recursive: true });
    await simpleGit(remoteDir).init(true, [`--initial-branch=${branch}`]);
    await simpleGit(TEMP_DIR).clone(remoteDir, localDir);
  }

  await commitFile(LOCAL_DEST_DIR, 'dest.txt');
  await simpleGit(LOCAL_DEST_DIR).push(['origin', 'develop', 'develop:main']);
  for (const file of ['.github/ci.yml', 'renovate.jsonc', 'src.txt']) await commitFile(LOCAL_SRC_DIR, file);
  await fs.mkdir(path.join(LOCAL_SRC_DIR, 'node_modules'));
});

test('syncs with repeated short options that a shell splits from one variable', async () => {
  expect(runCli('$PARAMS -d "$DEST"', '--force -v -i node_modules -i renovate.jsonc -b main').status).toBe(0);
  expect(await listDestFiles()).toEqual(['.github/ci.yml', 'src.txt']);

  await commitFile(LOCAL_SRC_DIR, 'src2.txt');
  expect(runCli('$PARAMS -d "$DEST" -b main', '-v -i node_modules -i renovate.jsonc').status).toBe(0);
  expect(await listDestFiles()).toEqual(['.github/ci.yml', 'src.txt', 'src2.txt']);
});

test('syncs with several patterns after one option', async () => {
  await commitFile(LOCAL_SRC_DIR, 'private.txt');
  const result = runCli(
    `--force --dest "$DEST" --branch main --ignore-patterns private.txt .github node_modules 'renovate.*'`
  );
  expect(result.status).toBe(0);
  expect(await listDestFiles()).toEqual(['src.txt']);
});

test('rejects quotes that a shell leaves in a variable without syncing', async () => {
  const result = runCli('$PARAMS -d "$DEST"', `--force -b main --ignore-patterns='src.txt'`);
  expect(result).toMatchObject({ status: 1, stdout: '' });
  expect(result.stderr).toContain('The value is enclosed in literal quotes.');
  expect(await listDestFiles()).toEqual(['dest.txt']);
});

test('rejects a second destination without syncing', async () => {
  const result = runCli('--force -b main -d "$DEST" -d "$DEST"');
  expect(result).toMatchObject({ status: 1, stdout: '' });
  expect(result.stderr).toContain("option '-d, --dest <string>' cannot be repeated");
  expect(await listDestFiles()).toEqual(['dest.txt']);
});

test.each([
  ['"$URL"', 'too many arguments'],
  [`-d "$DEST" -b "'$URL'"`, 'The value is enclosed in literal quotes.'],
  ['-d "$URL\n"', 'a control character'],
])('keeps the token of a rejected destination out of the error of: %s', (args, reason) => {
  const result = runCli(`--dry ${args}`);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(reason);
  expect(result.stdout + result.stderr).not.toContain('dummy-token');
});

test('keeps the token of a destination out of the pushed commit and the logs', async () => {
  await fs.appendFile(
    path.join(TEMP_DIR, 'config', 'git', 'config'),
    `[url "${REMOTE_DEST_DIR}"]\n\tinsteadOf = ${TOKEN_URL}\n`
  );
  const result = runCli('--force -v -b main -d "$URL"');
  expect(result.status).toBe(0);
  expect(result.stdout + result.stderr).not.toContain('dummy-token');
  const message = await simpleGit(REMOTE_DEST_DIR).raw(['log', '-1', '--format=%B', 'main']);
  expect(message).toContain('Replace all the files due to missing sync commit.');
});

test('removes the clone whether the sync succeeds, has nothing to push, or fails', async () => {
  expect(runCli('--force -b main -d "$DEST"').status).toBe(0);
  expect(await listClones()).toEqual([]);
  expect(runCli('-b main -d "$DEST"').status).toBe(0);
  expect(await listClones()).toEqual([]);
  expect(runCli('-b main -d "$DEST/missing"').status).toBe(1);
  expect(await listClones()).toEqual([]);
});

test('shows the changes of a dry run without pushing them or leaving the clone', async () => {
  await commitFile(LOCAL_SRC_DIR, '日本語.txt');

  const dry = runCli('--dry --force -b main -d "$DEST"');
  expect(dry.status).toBe(0);
  expect(dry.stdout).toContain('D\tdest.txt');
  expect(dry.stdout).toContain('A\tsrc.txt');
  expect(dry.stdout).toContain('A\t日本語.txt');
  expect(dry.stdout).not.toContain('+src.txt');

  const verbose = runCli('--dry --verbose --force -b main -d "$DEST"');
  expect(verbose.status).toBe(0);
  expect(verbose.stdout).toContain('A\tsrc.txt');
  expect(verbose.stdout).toContain('+src.txt');

  expect(await listDestFiles()).toEqual(['dest.txt']);
  expect(await listClones()).toEqual([]);
});

test('reports a successful sync even if the clone cannot be removed', async () => {
  await commitFile(LOCAL_SRC_DIR, 'locked/file.txt');
  // The clone inherits the mode, and the entries of a read-only directory cannot be removed.
  await fs.chmod(path.join(LOCAL_SRC_DIR, 'locked'), 0o555);
  try {
    const result = runCli('--force -b main -d "$DEST"');
    expect(result.status).toBe(0);
    const [clone] = await listClones();
    expect(clone).toBeDefined();
    expect(result.stdout).toContain(`Failed to remove ${path.join(CLONES_DIR, clone as string)}`);
    expect(await listDestFiles()).toContain('locked/file.txt');
  } finally {
    child_process.execFileSync('chmod', ['-R', 'u+w', LOCAL_SRC_DIR]);
  }
});

function runCli(args: string, params = ''): child_process.SpawnSyncReturns<string> {
  return child_process.spawnSync('sh', ['-c', `bun "$CLI" ${args}`], {
    cwd: LOCAL_SRC_DIR,
    encoding: 'utf8',
    env: { ...process.env, CLI: CLI_PATH, DEST: REMOTE_DEST_DIR, PARAMS: params, URL: TOKEN_URL },
  });
}

async function commitFile(repoDir: string, file: string): Promise<void> {
  await fs.mkdir(path.dirname(path.join(repoDir, file)), { recursive: true });
  await fs.writeFile(path.join(repoDir, file), file);
  await simpleGit(repoDir).add(file);
  await simpleGit(repoDir).commit(`add ${file}`);
}

async function listDestFiles(): Promise<string[]> {
  const files = await simpleGit(REMOTE_DEST_DIR).raw(['ls-tree', '-r', '--name-only', 'main']);
  return files.trim().split('\n');
}

function listClones(): Promise<string[]> {
  return fs.readdir(path.join(LOCAL_SRC_DIR, CLONES_DIR));
}
