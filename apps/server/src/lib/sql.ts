/**
 * Escapes Postgres LIKE/ILIKE metacharacters (`%`, `_`, `\`) so user-supplied
 * search input is matched literally instead of as a wildcard pattern.
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
