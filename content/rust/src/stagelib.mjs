// Shared helpers for the Rust track's Stage 2 and Stage 3 sources (src/stage2|stage3/*.mjs). Not a source itself: it lives outside
// the stage folders so the stage build does not load it. Every repo is a Cargo project; a check is a rustrun spec over the repo's
// files (content/tools/rustbuild.mjs specWithRuns): `files` overlays files, mode / args / stdin / bin / example replace the run's.
import { readFileSync } from 'node:fs';

/** The text of a repo file, for building variants of it (replace one line, keep the rest). */
export const repoFile = (repoId, path) => readFileSync(new URL(`../repos/${repoId}/files/${path}`, import.meta.url), 'utf8');

/**
 * Stage 3 (a crate with a library): a probe binary `src/bin/probe.rs` that uses the library and prints what the check states.
 * `uses` are the `use` lines, `body` the statements of `fn main`; `extra.dir` puts the probe in a workspace member (`calc-core/src/bin/probe.rs`). probeBin('use tally::Tally;', 'let t = Tally::new();\nprintln!("{}", t.total());', '0')
 */
export const probeBin = (uses, body, output, extra = {}) => {
  const { files = {}, dir, ...rest } = extra;
  const main = `${uses.trim()}\n\nfn main() {\n${body.trim().split('\n').map((l) => `    ${l}`).join('\n')}\n}\n`;
  return { ...rest, bin: 'probe', files: { [`${dir ? `${dir}/` : ''}src/bin/probe.rs`]: main, ...files }, ...(output !== undefined && { output }) };
};

/**
 * Stage 2 (one file, `src/main.rs`, no library to import): a test module appended to the file (as it is in the variant being checked,
 * see `append` in rustbuild.mjs) that runs `body` with every private item in scope; `cargo test` runs only that test and shows its
 * prints (`--nocapture`). The test harness's own lines are part of stdout, so state what the probe prints with `contains` (a
 * substring of stdout), not `output`.
 * probeTest('println!("probe {:?}", parse_line("x=2"));', { contains: 'probe Some(("x", "2"))' })
 */
export const probeTest = (body, extra = {}, file = 'src/main.rs') => ({
  ...extra,
  mode: 'test',
  args: ['--nocapture', '--exact', 'inkling_probe::probe'],
  append: {
    [file]: `#[cfg(test)]\nmod inkling_probe {\n    #[allow(unused_imports)]\n    use super::*;\n    #[test]\n    fn probe() {\n${body.trim().split('\n').map((l) => `        ${l}`).join('\n')}\n    }\n}\n`,
    ...(extra.append ?? {}),
  },
});

/**
 * A trace probe: after a function's opening text (`sigText`, as it occurs once in the file, ending in `{`), print `@@trace name`.
 * probe('src/lib.rs', '    pub fn add(&mut self, bucket: usize) {', 'add')
 */
export const probe = (file, sigText, name) => ({ file, from: `${sigText}\n`, to: `${sigText}\n${/^\s*/.exec(sigText)[0]}    println!("@@trace ${name}");\n` });

/** The 1-based line of the `nth` line of a repo file that contains `needle` (throws when there is none): answer keys follow the file, not a number typed by hand. */
export const lineOf = (text, needle, nth = 1) => {
  const hits = text.split('\n').flatMap((l, i) => (l.includes(needle) ? [i + 1] : []));
  if (hits.length < nth) throw new Error(`lineOf: no line ${nth} containing ${JSON.stringify(needle)}`);
  return hits[nth - 1];
};

/** The text of line `n` (1-based) of a repo file. */
export const textOfLine = (text, n) => text.split('\n')[n - 1];

/** First line to last line of the item whose opening line contains `open` (up to the line that is exactly the opening indent plus `}`). */
export const spanOf = (text, open) => {
  const ls = text.split('\n');
  const a = ls.findIndex((l) => l.includes(open));
  if (a < 0) throw new Error(`spanOf: no line containing ${JSON.stringify(open)}`);
  const indent = /^\s*/.exec(ls[a])[0];
  const b = ls.findIndex((l, i) => i > a && l === `${indent}}`);
  return [a + 1, b + 1];
};
