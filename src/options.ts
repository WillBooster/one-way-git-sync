import type { Args, Options } from '@willbooster/args';

export const options = {
  dest: {
    type: 'string',
    alias: 'd',
    once: true,
    description: 'A URL of a destination git repository.',
    required: true,
  },
  prefix: {
    type: 'string',
    alias: 'p',
    once: true,
    description:
      "A prefix of a commit hash used to generate a commit title, e.g. 'sync <prefix>/<hash>'. A typical value is like 'https://github.com/WillBooster/one-way-git-sync/commits'",
  },
  branch: {
    type: 'string',
    alias: 'b',
    once: true,
    description: 'Specify branch of destination repo.',
  },
  tag: {
    type: 'string',
    alias: 't',
    once: true,
    description: 'Specify tag to be created in destination repo.',
  },
  tagHash: {
    type: 'boolean',
    description: 'Create version+hash tag (e.g. v1.31.5-2-gcdde507). It should be a unique tag.',
  },
  tagVersion: {
    type: 'boolean',
    description: 'Create version tag (e.g. v1.31.5). It could be a non-unique tag.',
  },
  ignorePatterns: {
    type: 'string',
    multiple: 'greedy',
    alias: 'i',
    description:
      'Exclude the files whose path matches one of the given patterns. The patterns are processed by micromatch (https://github.com/micromatch/micromatch). You may specify the option multiple times.',
    default: ['.git', '.github', 'node_modules', '.renovaterc.*', 'renovate.*'],
  },
  dry: {
    type: 'boolean',
    description: 'Enable dry-run mode.',
  },
  force: {
    type: 'boolean',
    description: 'Force to overwrite the destination git repository.',
  },
  verbose: {
    type: 'boolean',
    alias: 'v',
    description: 'Show details logs.',
  },
} as const satisfies Options;

export type SyncOptions = Args<typeof options>;
