import { UsageError } from '@willbooster/args';

/** Printable ASCII characters that end no part of a URL, so that git and this file read the same credentials. */
const CREDENTIAL = String.raw`(?:[\w.~!$&'()*+,;=-]|%[2-7][\da-f])+`;
const URL_WITH_CREDENTIALS = new RegExp(
  String.raw`^https?://(?<username>${CREDENTIAL})(?::(?<password>${CREDENTIAL}))?@[\w.-]+(?::\d+)?(?:/[^\s@?#\\]*)?$`,
  'i'
);
/** An SSH login or a local path. */
const WITHOUT_CREDENTIALS = /^(?:(?:ssh:\/\/)?[\w.-]+@[^@]+$|\.{0,2}\/|file:\/\/\/)/i;

/** Git escapes control characters in its messages, so {@link hideCredentials} would not find such a destination there. */
export function checkDestination({ dest }: { dest: string }): void {
  if (/^\s|\s$|\p{Cc}/u.test(dest)) {
    throw new UsageError('The destination contains surrounding white space or a control character.');
  }
}

/**
 * Removes the credentials of the destination from the text of a failed git command. Git reads a malformed URL in its own
 * way and quotes parts of it, so its text is shown only for a destination of a known form.
 */
export function hideCredentials(text: string, dest: string): string {
  if (!dest.includes('@') || WITHOUT_CREDENTIALS.test(dest)) return text;

  const { username, password } = URL_WITH_CREDENTIALS.exec(dest)?.groups ?? {};
  if (!username) return 'Git failed. Its message is hidden, because it can contain the credentials of the destination.';

  // A shorter user name, such as `git` or `x`, is no token, but occurs in other words.
  const secrets = [dest, ...getSpellings(password ?? ''), ...getSpellings(username.length > 3 ? username : '')];
  const pattern = secrets
    .filter(Boolean)
    .toSorted((a, b) => b.length - a.length)
    .map((secret) => RegExp.escape(secret))
    .join('|');
  // Git writes percent-encoding in lower case.
  return text.replaceAll(new RegExp(pattern, 'gi'), '***');
}

function getSpellings(value: string): string[] {
  const decoded = decodeURIComponent(value);
  // `encodeURIComponent` leaves these characters, which git encodes.
  const encoded = encodeURIComponent(decoded).replaceAll(
    /[!'()*]/g,
    (character) => `%${character.codePointAt(0)?.toString(16)}`
  );
  return [value, decoded, encoded];
}
