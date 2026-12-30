import { UsageError } from '@willbooster/args';

/** Git escapes control characters in its messages, so {@link hideCredentials} would not find such a destination there. */
export function checkDestination({ dest }: { dest: string }): void {
  if (/^\s|\s$|\p{Cc}/u.test(dest)) {
    throw new UsageError('The destination contains surrounding white space or a control character.');
  }
}

/**
 * Removes the credentials of the destination from the text of a failed git command.
 *
 * The destination and each part before its last `@` are hidden: in a malformed URL, for example with a slash in the
 * token, the credentials cannot be told from the host and the path.
 */
export function hideCredentials(text: string, dest: string): string {
  const parts = dest
    .slice(0, Math.max(dest.lastIndexOf('@'), 0))
    .replace(/^[a-z][\w+.-]*:\/\//i, '')
    .split(/[/:?#@]/)
    // Shorter parts, such as the user name `git`, reveal nothing but occur in other words.
    .filter((part) => part.length > 3);
  if (parts.length === 0) return text;

  let secrets: string[];
  try {
    secrets = [dest, ...parts.flatMap(getSpellings)];
  } catch {
    return 'Git failed. Its message is hidden, because it can contain the credentials of the destination.';
  }
  const pattern = secrets
    .toSorted((a, b) => b.length - a.length)
    .map((secret) => RegExp.escape(secret))
    .join('|');
  // Git writes percent-encoding in lower case.
  return text.replaceAll(new RegExp(pattern, 'giu'), '***');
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
