// Shared helpers for the Rust track's Stage 2 and Stage 3 sources (src/stage2|stage3/*.mjs). Not a source itself: it lives outside
// the stage folders so the stage build does not load it. Every repo is a Cargo project; a check is a rustrun spec over the repo's
// files (content/tools/rustbuild.mjs specWithRuns): `files` overlays files, mode / args / stdin / bin / example replace the run's.
import { readFileSync } from 'node:fs';

/** The text of a repo file, for building variants of it (replace one line, keep the rest). */
export const repoFile = (repoId, path) => readFileSync(new URL(`../repos/${repoId}/files/${path}`, import.meta.url), 'utf8');

/**
 * Stage 3 (a crate with a library): a probe binary `src/bin/probe.rs` that uses the library and prints what the check states.
 * `uses` are the `use` lines, `body` the statements of `fn main`. probeBin('use tally::Tally;', 'let t = Tally::new();\nprintln!("{}", t.total());', '0')
 */
export const probeBin = (uses, body, output, extra = {}) => {
  const { files = {}, ...rest } = extra;
  const main = `${uses.trim()}\n\nfn main() {\n${body.trim().split('\n').map((l) => `    ${l}`).join('\n')}\n}\n`;
  return { ...rest, bin: 'probe', files: { 'src/bin/probe.rs': main, ...files }, ...(output !== undefined && { output }) };
};

/**
 * Stage 2 (one file, `src/main.rs`, no library to import): the file's own text with a test module appended that runs `body` with
 * every private item in scope, then `cargo test` runs only that test and shows its prints (`--nocapture`). The test harness's own
 * lines are part of stdout, so state what the probe prints with `contains` (a substring of stdout), not `output`.
 * probeTest(repoFile(id, 'src/main.rs'), 'println!("probe {:?}", parse_line("x=2"));', { contains: 'probe Some(("x", "2"))' })
 */
export const probeTest = (mainText, body, extra = {}) => ({
  ...extra,
  mode: 'test',
  args: ['--nocapture', '--exact', 'inkling_probe::probe'],
  files: {
    'src/main.rs': `${mainText.replace(/\n*$/, '\n')}\n#[cfg(test)]\nmod inkling_probe {\n    #[allow(unused_imports)]\n    use super::*;\n    #[test]\n    fn probe() {\n${body.trim().split('\n').map((l) => `        ${l}`).join('\n')}\n    }\n}\n`,
    ...(extra.files ?? {}),
  },
});

/**
 * A trace probe: after a function's opening text (`sigText`, as it occurs once in the file, ending in `{`), print `@@trace name`.
 * probe('src/lib.rs', '    pub fn add(&mut self, bucket: usize) {', 'add')
 */
export const probe = (file, sigText, name) => ({ file, from: `${sigText}\n`, to: `${sigText}\n${/^\s*/.exec(sigText)[0]}    println!("@@trace ${name}");\n` });
