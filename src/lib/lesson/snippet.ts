// Lesson snippets. Most are one script; a snippet that lists several files, each headed by a `// name.js` comment
// line (the modules lesson), runs as real ES modules: the last file is the entry and imports the others.
import { runCode, type RunResult } from '../runner/sandbox';

const HEADER = /^\/\/ ([\w.-]+\.m?js)\s*$/;
/** C and C++ listings head each file with `// name.c` / `// name.h` / `// name.cpp` / `// name.hpp`. */
const NATIVE_HEADER = /^\/\/ ([\w.-]+\.(?:c|h|cpp|cc|cxx|hpp|hh|ipp))\s*$/;
const STD_LINE = /^\s*\/\/\s*std=\S+\s*$/;

/** A C or C++ snippet that lists several files: their sources, and where each starts in the listing (to map diagnostics back to its lines). */
export interface NativeListing {
  files: Record<string, string>;
  /** Source files that define `main` (the program's entry points). */
  mains: string[];
  /** File name -> number of listing lines before the file's first line (listing line = offset + file line). */
  offsets: Record<string, number>;
}

/**
 * The files of a multi-file C / C++ snippet, or null for a single file. A first-line `// std=` comment may precede the
 * first header (it stays out of the files; the caller reads it from the whole snippet). Needs two or more files.
 */
export function nativeListing(snippet: string): NativeListing | null {
  const lines = snippet.split('\n');
  const parts: { name: string; from: number; body: string[] }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = NATIVE_HEADER.exec(lines[i]);
    if (m) parts.push({ name: m[1], from: i + 1, body: [] });
    else if (parts.length) parts[parts.length - 1].body.push(lines[i]);
    else if (lines[i].trim() && !STD_LINE.test(lines[i])) return null;
  }
  if (parts.length < 2 || new Set(parts.map((p) => p.name)).size !== parts.length) return null;
  const files: Record<string, string> = {};
  const offsets: Record<string, number> = {};
  for (const p of parts) {
    files[p.name] = p.body.join('\n').replace(/\s+$/, '') + '\n';
    offsets[p.name] = p.from;
  }
  const mains = parts.filter((p) => /\.(c|cpp|cc|cxx)$/.test(p.name) && /\bmain\s*\(/.test(files[p.name])).map((p) => p.name);
  return { files, mains, offsets };
}

/** The files of a multi-file snippet, or null for an ordinary single script. */
export function snippetFiles(snippet: string): { entry: string; modules: Record<string, string> } | null {
  const files: [string, string[]][] = [];
  for (const line of snippet.split('\n')) {
    const m = HEADER.exec(line);
    if (m) files.push([m[1], []]);
    else if (files.length) files[files.length - 1][1].push(line);
    else if (line.trim()) return null; // code before the first header: not a file listing
  }
  if (files.length < 2) return null;
  const text = (lines: string[]) => lines.join('\n').trim() + '\n';
  const modules = Object.fromEntries(files.slice(0, -1).map(([name, lines]) => [name, text(lines)]));
  return { entry: text(files[files.length - 1][1]), modules };
}

export function runSnippet(snippet: string): Promise<RunResult> {
  const f = snippetFiles(snippet);
  return f ? runCode(f.entry, { modules: f.modules }) : runCode(snippet);
}
