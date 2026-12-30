import { expect, test } from 'vitest';

import { hideCredentials } from '../../src/destination.js';

const HIDDEN = 'Git failed. Its message is hidden, because it can contain the credentials of the destination.';

test.each([
  ['https://oauth2:s3cret@example.com/r.git', "fatal: 'https://oauth2:s3cret@example.com/r.git/'", "fatal: '***/'"],
  ['https://oauth2:s3cret@example.com/r.git', 'token s3cret expired', 'token *** expired'],
  [
    'https://s3cret@example.com/r.git',
    "Password for 'https://s3cret@example.com'",
    "Password for 'https://***example.com'",
  ],
  ['https://a:s%2Fc!@example.com/r.git', 's%2Fc! s/c! s%2fc%21', '*** *** ***'],
  // A slash that is not encoded ends the host, so the parts of the token are unknown.
  ['https://oauth2:12/s3cret@example.com/r.git', 'Could not resolve host: oauth2', HIDDEN],
  ['https://oauth2:s3/cret@example.com/r.git', 'Port number was not a decimal number', HIDDEN],
  ['https://a:s%zz@example.com/r.git', 'fatal: s%zz', HIDDEN],
])('hides the credentials of %s in: %s', (dest, text, expected) => {
  expect(hideCredentials(text, dest)).toBe(expected);
});

test.each(['https://example.com/r.git', 'git@example.com:o/r.git', 'file:///srv/r@staging.git', '/srv/r@staging.git'])(
  'keeps the message for %s, which has no credentials',
  (dest) => {
    expect(hideCredentials(`fatal: ${dest} not found`, dest)).toBe(`fatal: ${dest} not found`);
  }
);
