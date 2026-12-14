/**
 * Locate one page number in a PageScript source.
 * pageIndex 0 is the first number after `pages`, matching playback step 1.
 * Later copies of the same number are separate tokens.
 */

export function pageTokenRange(
  source: string,
  pageIndex: number,
): { from: number; to: number } | null {
  if (!Number.isInteger(pageIndex) || pageIndex < 0) return null;

  const lines = source.split("\n");
  let offset = 0;

  for (const raw of lines) {
    const hash = raw.indexOf("#");
    const code = hash === -1 ? raw : raw.slice(0, hash);
    const head = /^\s*pages\b/i.exec(code);
    if (head) {
      const numbers = /\d+/g;
      numbers.lastIndex = head[0].length;
      let seen = 0;
      let match: RegExpExecArray | null;
      while ((match = numbers.exec(code))) {
        if (seen === pageIndex) {
          return {
            from: offset + match.index,
            to: offset + match.index + match[0].length,
          };
        }
        seen += 1;
      }
      return null;
    }
    offset += raw.length + 1;
  }

  return null;
}
