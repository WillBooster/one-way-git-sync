import { type Args, type Options, UsageError } from '@willbooster/args';

const text = { type: 'string', parse: checkText } as const;

export const options = {
  dest: {
    ...text,
    alias: 'd',
    once: true,
    // The URL can hold an access token, which an error message would show.
    secret: true,
    description: 'A URL of a destination git repository.',
    required: true,
  },
  prefix: {
    ...text,
    alias: 'p',
    once: true,
    description:
      "A prefix of a commit hash used to generate a commit title, e.g. 'sync <prefix>/<hash>'. A typical value is like 'https://github.com/WillBooster/one-way-git-sync/commits'",
  },
  branch: {
    ...text,
    alias: 'b',
    once: true,
    description: 'Specify branch of destination repo.',
  },
  tag: {
    ...text,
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
    ...text,
    multiple: 'greedy',
    alias: 'i',
    description:
      'Exclude the files whose path matches one of the given patterns. The patterns are processed by micromatch (https://github.com/micromatch/micromatch). You may specify the option multiple times.',
    default: ['.git', '.github', 'node_modules', '.renovaterc.*', 'renovate.*'],
  },
  dry: {
    type: 'boolean',
    description: 'Show the files to be changed without pushing them. With --verbose, also show their content diff.',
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

/** Either value would silently name another branch, exclude no file, or skip the tag, and the push would still succeed. */
function checkText(value: string): string {
  if (value === '-') throw new UsageError('Expected a value instead of a dash.');
  if (/^(["']).*\1$/su.test(value)) throw new UsageError('The value is enclosed in literal quotes.');
  return value;
}
