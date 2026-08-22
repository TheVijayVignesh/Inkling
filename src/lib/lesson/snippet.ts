// Lesson snippets. Most are one script; a snippet that lists several files, each headed by a `// name.js` comment
// line (the modules lesson), runs as real ES modules: the last file is the entry and imports the others.
import { runCode, type RunResult } from '../runner/sandbox';

const HEADER = /^\/\/ ([\w.-]+\.m?js)\s*$/;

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
