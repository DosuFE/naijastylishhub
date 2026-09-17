/** Escapes `%`, `_`, and `\` so user input cannot broaden an ILIKE pattern. */
export const escapeIlikePattern = (value: string): string =>
  value.replace(/[%_\\]/g, '\\$&');

export const toIlikeContains = (value: string): string =>
  `%${escapeIlikePattern(value.trim())}%`;
