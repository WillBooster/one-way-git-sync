import { UsageError } from '@willbooster/args';

/** Git escapes control characters in its messages, so {@link hideCredentials} would not find such a destination there. */
export function checkDestination({ dest }: { dest: string }): void {
  if (/^\s|\s$|\p{Cc}/u.test(dest)) {
    throw new UsageError('The destination contains surrounding white space or a control character.');
  }
}

/** Removes the credentials of the destination from the text of a failed git command. */
export function hideCredentials(text: string, dest: string): string {
  const [, authority] = /^[^/]+:\/\/([^/]+)/.exec(dest) ?? [];
  if (!authority || !dest.includes('@')) return text;

  let secrets: string[];
  try {
    const { username, password } = new URL(dest);
    if (!username && !password) throw new TypeError('The credentials cannot be told from the host and the path.');
    const userInfo = authority.slice(0, authority.lastIndexOf('@'));
    const [rawUsername = '', ...rawPassword] = userInfo.split(':');
    secrets = [
      dest,
      userInfo,
      ...[rawPassword.join(':'), password].flatMap(getSpellings),
      // Git shows a user name only in a URL, and names such as `x` occur everywhere else.
      ...[rawUsername, username].flatMap(getSpellings).map((name) => `${name}@`),
    ];
  } catch {
    return 'Git failed. Its message is hidden, because it can contain the credentials of the destination.';
  }

  const patterns = secrets.filter((secret) => secret && secret !== '@').map((secret) => RegExp.escape(secret));
  // Git writes percent-encoding in lower case.
  return text.replaceAll(new RegExp(patterns.toSorted((a, b) => b.length - a.length).join('|'), 'giu'), '***');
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
