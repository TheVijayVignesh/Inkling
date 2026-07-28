// In-memory global search over repo files (spec §8.3). Plain substring, optional case sensitivity.

export interface SearchMatch {
  file: string;
  line: number; // 1-based
  col: number; // 1-based
  length: number;
  preview: string; // the whole line, trimmed of trailing whitespace
}

export const MAX_MATCHES = 500;

export function searchFiles(
  files: Record<string, string>,
  query: string,
  { caseSensitive = false }: { caseSensitive?: boolean } = {},
): { matches: SearchMatch[]; truncated: boolean } {
  const matches: SearchMatch[] = [];
  if (!query) return { matches, truncated: false };
  const needle = caseSensitive ? query : query.toLowerCase();
  for (const file of Object.keys(files).sort()) {
    const lines = files[file].split('\n');
    for (let i = 0; i < lines.length; i++) {
      const hay = caseSensitive ? lines[i] : lines[i].toLowerCase();
      let at = hay.indexOf(needle);
      while (at !== -1) {
        if (matches.length === MAX_MATCHES) return { matches, truncated: true };
        matches.push({ file, line: i + 1, col: at + 1, length: query.length, preview: lines[i].trimEnd() });
        at = hay.indexOf(needle, at + needle.length);
      }
    }
  }
  return { matches, truncated: false };
}
