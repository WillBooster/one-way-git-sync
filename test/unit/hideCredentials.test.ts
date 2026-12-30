import { expect, test } from 'vitest';

import { hideCredentials } from '../../src/destination.js';

test.each([
  ['https://oauth2:s3cret@example.com/r.git', "fatal: 'https://oauth2:s3cret@example.com/r.git/'", "fatal: '***/'"],
  ['https://oauth2:s3cret@example.com/r@v1.git', 'token s3cret expired', 'token *** expired'],
  ['https://s3cret:x@example.com/r.git', "for 'https://s3cret@example.com'", "for 'https://***@example.com'"],
  ['https://a:s%2Fcret!@example.com/r.git', 's%2Fcret! s/cret! s%2fcret%21', '*** *** ***'],
  [
    'https://o:12/s3cret@example.com/r.git',
    'Failed to connect to o port 12: s3cret',
    'Failed to connect to o port 12: ***',
  ],
  ['https://s3cret/2@example.com/r.git', 'Could not resolve host: s3cret', 'Could not resolve host: ***'],
  ['https:///o:s3cret@example.com/r.git', "fatal: 'https:///o:s3cret@example.com/r.git/'", "fatal: '***/'"],
])('hides the credentials of %s in: %s', (dest, text, expected) => {
  expect(hideCredentials(text, dest)).toBe(expected);
});

test('hides the whole text if the credentials cannot be decoded', () => {
  expect(hideCredentials('fatal: s3cret%zz', 'https://a:s3cret%zz@example.com/r.git')).not.toContain('s3cret');
});

test.each([
  ['https://example.com/r.git', "fatal: repository 'https://example.com/r.git/' not found"],
  ['ssh://git@example.com/r.git', 'fatal: Could not read from ssh://git@example.com/r.git'],
  ['https://example.com/r@staging.git', 'The requested URL returned error: 403'],
])('keeps the reason of git for %s', (dest, text) => {
  expect(hideCredentials(text, dest)).toBe(text);
});
