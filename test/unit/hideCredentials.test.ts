import { expect, test } from 'vitest';

import { hideCredentials } from '../../src/destination.js';

test.each([
  ['https://oauth2:s3cret@example.com/r.git', "fatal: 'https://oauth2:s3cret@example.com/r.git/'", "fatal: '***/'"],
  ['https://git:s3cret@example.com/r.git', 'remote: git token s3cret expired', 'remote: git token *** expired'],
  ['https://s3cret:x@example.com/r.git', "for 'https://s3cret@localhost'", "for 'https://***@localhost'"],
  ['https://a:s%2Fcret!@example.com/r.git', 's%2Fcret! s/cret! s%2fcret%21', '*** *** ***'],
])('hides the credentials of %s in: %s', (dest, text, expected) => {
  expect(hideCredentials(text, dest)).toBe(expected);
});

test.each([
  'https://o:12/s3cret@example.com/r.git',
  'https://s3cret/2@example.com/r.git',
  'https:///o:s3cret@example.com/r.git',
  'https://o:P@s3cret@example.com/r.git',
  'https://o:s3:cret@example.com/r.git',
  'https://o:s3cret%zz@example.com/r.git',
  'https://o:s3cret#@example.com/r.git',
  'o:s3cret@example.com/r.git',
])('hides the whole text for %s, which git can read in another way', (dest) => {
  expect(hideCredentials('s3cret 403', dest)).toMatch(/^Git failed\./);
});

test.each([
  'https://example.com/r.git',
  'ssh://git@example.com/r.git',
  'git@example.com:o/r.git',
  '/srv/r@staging.git',
  'file:///srv/r@staging.git',
])('keeps the text for %s, which has no credentials', (dest) => {
  expect(hideCredentials(`fatal: ${dest} not found by git`, dest)).toBe(`fatal: ${dest} not found by git`);
});
