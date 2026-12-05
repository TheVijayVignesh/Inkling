// Test fixture generator for content/tools/build-c.test.ts: three tiny "bosses" (the build requires exactly three) for the c, cpp, py, react
// or rust track, written under <root>/<track>/ (src/bosses/*.json, bosses/<id>/*, repos/<repoId>/files/*). Not content; never published.
// The bug: mini sum skips the last element (`i < n - 1`); the driver prints the sum, so before prints 7 and after prints 12.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const LANG = {
  c: { ext: 'c', hdr: 'h', std: 'c17', src: 'mini.c', driver: 'driver.c' },
  cpp: { ext: 'cpp', hdr: 'hpp', std: 'c++20', src: 'mini.cpp', driver: 'driver.cpp' },
  py: { ext: 'py', src: 'mini.py', driver: 'driver.py' },
  react: { ext: 'jsx', src: 'mini.jsx', driver: 'inkling-driver.jsx' },
  rust: { ext: 'rs', src: 'src/lib.rs', driver: 'examples/driver.rs' },
};

const filesFor = (track) => {
  if (track === 'react')
    return {
      'LICENSE.txt': 'MIT License\n\nCopyright (c) Inkling fixture\n',
      'mini.jsx': 'export function load(x) {\n  return x < 0 ? 0 : x;\n}\n\nexport function addUp(values) {\n  let result = 0;\n  for (let i = 0; i < values.length - 1; i++) {\n    result += load(values[i]);\n  }\n  return result;\n}\n\nexport default function Sum({ values }) {\n  return <p>sum={addUp(values)}</p>;\n}\n',
      'inkling-driver.jsx': "import Sum from './mini';\n\nexport default function Driver() {\n  return <Sum values={[3, -1, 4, 5]} />;\n}\n",
    };
  if (track === 'rust')
    return {
      'LICENSE.txt': 'MIT License\n\nCopyright (c) Inkling fixture\n',
      'Cargo.toml': '[package]\nname = "mini"\nversion = "0.1.0"\nedition = "2024"\n\n[dependencies]\n',
      'src/lib.rs': 'pub fn load(x: i32) -> i32 {\n    if x < 0 { 0 } else { x }\n}\n\npub fn add_up(values: &[i32]) -> i32 {\n    let mut result = 0;\n    for i in 0..values.len() - 1 {\n        result += load(values[i]);\n    }\n    result\n}\n\npub fn run(values: &[i32]) -> i32 {\n    add_up(values)\n}\n',
      'examples/driver.rs': 'fn main() {\n    println!("sum={}", mini::run(&[3, -1, 4, 5]));\n}\n',
    };
  if (track === 'py')
    return {
      'LICENSE.txt': 'MIT License\n\nCopyright (c) Inkling fixture\n',
      'mini.py': 'def load(x):\n    return 0 if x < 0 else x\n\n\ndef add_up(values):\n    result = 0\n    for i in range(len(values) - 1):\n        result += load(values[i])\n    return result\n\n\ndef run(values):\n    return add_up(values)\n',
      'driver.py': 'from mini import run\n\nprint("sum=%d" % run([3, -1, 4, 5]))\n',
    };
  if (track === 'c')
    return {
      'LICENSE.txt': 'MIT License\n\nCopyright (c) Inkling fixture\n',
      'mini.h': '#ifndef MINI_H\n#define MINI_H\nint mini_load(int x);\nint mini_sum(const int *v, int n);\nint mini_run(const int *v, int n);\n#endif\n',
      'mini.c': '#include "mini.h"\n\nint mini_load(int x) {\n    return x < 0 ? 0 : x;\n}\n\nint mini_sum(const int *v, int n) {\n    int total = 0;\n    for (int i = 0; i < n - 1; i++) {\n        total += mini_load(v[i]);\n    }\n    return total;\n}\n\nint mini_run(const int *v, int n) {\n    return mini_sum(v, n);\n}\n',
      'driver.c': '#include <stdio.h>\n#include "mini.h"\n\nint main(void) {\n    int v[] = {3, -1, 4, 5};\n#ifdef MINI_VERBOSE\n    puts("verbose");\n#endif\n    printf("sum=%d\\n", mini_run(v, 4));\n    return 0;\n}\n',
    };
  return {
    'LICENSE.txt': 'MIT License\n\nCopyright (c) Inkling fixture\n',
    'mini.hpp': '#pragma once\nclass Mini {\npublic:\n    int load(int x) const;\n    int sum(const int *v, int n) const;\n    int run(const int *v, int n) const;\n};\n',
    'mini.cpp': '#include "mini.hpp"\n\nint Mini::load(int x) const {\n    return x < 0 ? 0 : x;\n}\n\nint Mini::sum(const int *v, int n) const {\n    int total = 0;\n    for (int i = 0; i < n - 1; i++) {\n        total += load(v[i]);\n    }\n    return total;\n}\n\nint Mini::run(const int *v, int n) const {\n    return sum(v, n);\n}\n',
    'driver.cpp': '#include <cstdio>\n#include "mini.hpp"\n\nint main() {\n    int v[] = {3, -1, 4, 5};\n#ifdef MINI_VERBOSE\n    std::puts("verbose");\n#endif\n    std::printf("sum=%d\\n", Mini().run(v, 4));\n    return 0;\n}\n',
  };
};

/** The reference diff (the one-line fix) for `src`. */
const diffFor = (src) =>
  src.endsWith('.jsx')
    ? `diff --git a/${src} b/${src}\n--- a/${src}\n+++ b/${src}\n@@ -4,7 +4,7 @@\n \n export function addUp(values) {\n   let result = 0;\n-  for (let i = 0; i < values.length - 1; i++) {\n+  for (let i = 0; i < values.length; i++) {\n     result += load(values[i]);\n   }\n   return result;\n`
    : src.endsWith('.rs')
    ? `diff --git a/${src} b/${src}\n--- a/${src}\n+++ b/${src}\n@@ -4,7 +4,7 @@\n \n pub fn add_up(values: &[i32]) -> i32 {\n     let mut result = 0;\n-    for i in 0..values.len() - 1 {\n+    for i in 0..values.len() {\n         result += load(values[i]);\n     }\n     result\n`
    : src.endsWith('.py')
    ? `diff --git a/${src} b/${src}\n--- a/${src}\n+++ b/${src}\n@@ -4,7 +4,7 @@\n \n def add_up(values):\n     result = 0\n-    for i in range(len(values) - 1):\n+    for i in range(len(values)):\n         result += load(values[i])\n     return result\n \n`
    :
  `diff --git a/${src} b/${src}\n--- a/${src}\n+++ b/${src}\n@@ -6,7 +6,7 @@\n \n ${track0(src)}\n     int total = 0;\n-    for (int i = 0; i < n - 1; i++) {\n+    for (int i = 0; i < n; i++) {\n         total += ${src.endsWith('.c') ? 'mini_load' : 'load'}(v[i]);\n     }\n     return total;\n`;
const track0 = (src) => (src.endsWith('.c') ? 'int mini_sum(const int *v, int n) {' : 'int Mini::sum(const int *v, int n) const {');

/** Writes the three fixture bosses `<track>-boss-mini-a|b|c` (issue ids `…-01`). `edit(issue, boss)` may change the first one (negative tests). */
export function writeBossFixtures(root, track, edit = () => {}) {
  const l = LANG[track];
  const write = (rel, text) => {
    const p = join(root, track, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof text === 'string' ? text : JSON.stringify(text, null, 2) + '\n');
  };
  const fn = track === 'c' ? ['mini_run', 'mini_sum', 'mini_load'] : track === 'py' || track === 'rust' ? ['run', 'add_up', 'load'] : track === 'react' ? ['Sum', 'addUp', 'load'] : ['run', 'sum', 'load'];
  for (const [i, tag] of ['a', 'b', 'c'].entries()) {
    const repoId = `${track}-boss-mini-${tag}`;
    const id = `${repoId}-01`;
    for (const [f, text] of Object.entries(filesFor(track))) write(`repos/${repoId}/files/${f}`, text);
    write(`bosses/${id}/SOURCE.md`, `# Source\n\nFixture for the content tests.\n`);
    write(`bosses/${id}/upstream.diff`, diffFor(l.src));
    write(`bosses/${id}/art-brief.md`, 'A small test creature.\n');
    const rub = (n) => Array.from({ length: n }, (_, k) => ({ id: `p${k + 1}`, point: `Point ${k + 1} of the rubric.`, weight: 2 }));
    const issue = {
      id,
      repoId,
      title: 'The Short Count',
      text: 'A caller sums four readings and gets a total that is too small by the last reading. Nothing crashes and no warning appears.',
      hints: ['Compare the total with the readings by hand.', 'Look at what bounds the loop that adds the readings.', 'Check the last pass of the loop.'],
      tracePrompt: 'Start where the program begins and end where the readings are added. Name each function once, in order.',
      goldTrace: [track === 'py' ? { file: l.driver } : { file: l.driver, name: track === 'react' ? 'Driver' : 'main' }, ...fn.map((name) => ({ file: l.src, name }))],
      goldFiles: [l.src],
      goldFunctions: [{ file: l.src, name: fn[1] }],
      goldRanges: [{ file: l.src, range: track === 'py' || track === 'react' || track === 'rust' ? [7, 7] : [9, 9] }],
      rootCauseRubric: rub(3),
      fixRubric: rub(2),
      regressionRubric: rub(2),
      referenceDiff: diffFor(l.src),
    };
    const boss = {
      license: { spdx: 'MIT', holder: 'Inkling fixture', file: 'LICENSE.txt' },
      upstream: { url: 'https://github.com/example/mini', parent: 'a'.repeat(40), fix: 'b'.repeat(40) },
      ...(track === 'react'
        ? { mount: { entry: l.driver }, before: { text: 'sum=7' }, after: { text: 'sum=12' } }
        : track === 'rust'
        ? { runs: [{ mode: 'run', example: 'driver' }, { mode: 'test' }], before: { stdout: 'sum=7\n' }, after: { stdout: 'sum=12\n' } }
        : track === 'py'
        ? { run: { entry: l.driver }, before: { stdout: 'sum=7\n' }, after: { stdout: 'sum=12\n' } }
        : { build: { entries: [l.driver, l.src], std: l.std, defines: ['MINI_VERBOSE=1'] }, before: { stdout: 'verbose\nsum=7\n' }, after: { stdout: 'verbose\nsum=12\n' } }),
    };
    if (i === 0) edit(issue, boss);
    write(`src/bosses/${id}.json`, issue);
    write(`bosses/${id}/boss.json`, boss);
  }
}

/** Edit for the C fixture's steps file: the explain step reads a number from stdin (`verify.stdin`), so the built step carries `stdin`. */
export const stdinStepEdit = (text) =>
  text.replace(
    /text: 'printf formats values into text\. This prints `42`\.',\n\s+code: '[^\n]*',/,
    `text: 'scanf reads a number from the input box.',\n      code: '#include <stdio.h>\\nint main(void) {\\n  int n = 0;\\n  scanf("%d", &n);\\n  printf("%d\\\\n", n);\\n  return 0;\\n}\\n',\n      verify: { stdin: '7\\n', output: '7' },`,
  );
