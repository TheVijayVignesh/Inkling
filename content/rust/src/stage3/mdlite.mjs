import { lineOf, probe, probeBin, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s3-mdlite';
const ESC = repoFile(ID, 'src/escape.rs');
const BLOCK = repoFile(ID, 'src/block.rs');
const LIB = repoFile(ID, 'src/lib.rs');
const HTML = repoFile(ID, 'src/html.rs');
const INLINE = repoFile(ID, 'src/inline.rs');
const MAIN = repoFile(ID, 'src/main.rs');
const nth = (text, s) => text.split('\n')[lineOf(text, s) - 1];

const fast = lineOf(ESC, "if !text.contains(['&', '<']) {");
const head = lineOf(BLOCK, 'if level == 0 || level > 6 {');
const [phA, phB] = spanOf(BLOCK, 'fn parse_heading(');
const [pbA, pbB] = spanOf(BLOCK, 'pub fn parse_blocks(');
const [riA, riB] = spanOf(INLINE, 'pub fn render_inline(');
const [ehA, ehB] = spanOf(ESC, 'pub fn escape_html(');

export default {
  id: ID,
  stage: 3,
  sizeTier: 'medium',
  runs: [
    { mode: 'run', args: ['sample.md'], output: "<h1 id=\"release-notes\">Release notes</h1>\n<p>Version 2 is <em>faster</em> and <strong>simpler</strong>, see the <a href=\"https://example.com/log?a=1&amp;b=2\">changelog</a>.\nSpeed went from 3 &lt; 5 &amp; 8 &gt; 5 in every test.</p>\n<h1 id=\"hashtag-is-just-a-word-not-a-title\">hashtag is just a word, not a title.</h1>\n<h2 id=\"changes\">Changes</h2>\n<ul>\n<li>fixed <code>a &lt; b</code> in the parser</li>\n<li>support for <code>-></code> in code</li>\n<li>3 > 2 is now shown correctly</li>\n</ul>\n<pre><code class=\"language-rust\">fn max(a: u8, b: u8) -> u8 { if a > b { a } else { b } }</code></pre>\n<blockquote>\n<p>Quoted text &amp; more</p>\n</blockquote>" },
    { mode: 'run', args: ['--toc', 'sample.md'], output: "<nav>\n<ul>\n<li class=\"level-1\"><a href=\"#release-notes\">Release notes</a></li>\n<li class=\"level-1\"><a href=\"#hashtag-is-just-a-word-not-a-title\">hashtag is just a word, not a title.</a></li>\n<li class=\"level-2\"><a href=\"#changes\">Changes</a></li>\n</ul>\n</nav>\n<h1 id=\"release-notes\">Release notes</h1>\n<p>Version 2 is <em>faster</em> and <strong>simpler</strong>, see the <a href=\"https://example.com/log?a=1&amp;b=2\">changelog</a>.\nSpeed went from 3 &lt; 5 &amp; 8 &gt; 5 in every test.</p>\n<h1 id=\"hashtag-is-just-a-word-not-a-title\">hashtag is just a word, not a title.</h1>\n<h2 id=\"changes\">Changes</h2>\n<ul>\n<li>fixed <code>a &lt; b</code> in the parser</li>\n<li>support for <code>-></code> in code</li>\n<li>3 > 2 is now shown correctly</li>\n</ul>\n<pre><code class=\"language-rust\">fn max(a: u8, b: u8) -> u8 { if a > b { a } else { b } }</code></pre>\n<blockquote>\n<p>Quoted text &amp; more</p>\n</blockquote>" },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A renderer for a small subset of Markdown. The text is first cut into blocks (headings, paragraphs, lists, code fences, quotes, rules) that borrow slices of the input, then each block is written as HTML, with the text inside it rendered for emphasis, code and links. Text is escaped for HTML without copying when nothing needs escaping. A table of contents can be added in front. The README lists what the renderer promises. The Study console shows two runs on `sample.md`, with and without `--toc`, and the tests.',
    files: [
      { path: 'src/lib.rs', role: 'Declares the modules and the entry points `render` and `render_with_toc`.' },
      { path: 'src/block.rs', role: 'Block types that borrow the input, and the line-by-line parser that finds them, with unit tests.' },
      { path: 'src/inline.rs', role: 'Renders the text inside a block: code spans, strong, emphasis and links; escapes the rest.' },
      { path: 'src/escape.rs', role: 'HTML escaping that returns a `Cow`, borrowing the text when nothing needs to change.' },
      { path: 'src/html.rs', role: 'Writes each block as HTML and gives headings their ids.' },
      { path: 'src/toc.rs', role: 'Makes heading ids, unique within a document, and the table of contents.' },
      { path: 'src/main.rs', role: 'Reads a file or standard input and prints the HTML, with a table of contents for `--toc`.' },
      { path: 'tests/render.rs', role: 'Integration tests of whole documents through the public `render` functions.' },
    ],
    lessons: ['rust-slices', 'rust-lifetimes', 'rust-lifetimes-deep', 'rust-strings', 'rust-enums-match', 'rust-iterator-patterns', 'rust-modules-cargo', 'rust-performance'],
    lookFor: [
      'Compare the recorded HTML of `sample.md` with the README, rule by rule, and with what a browser would need to show the text correctly.',
      'For each check on a line of the input, ask which lines pass it that the README says should not.',
      'Follow one slice of the input from the parser to the output and say which functions borrow it and which copy it.',
      'For each function that decides whether a line or a piece of text is special, write down the exact condition and compare it with the README rule.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-strings', 'rust-performance'],
      file: 'sample.md',
      prompt: 'The README says every `>` in text and in code is written as `&gt;`. In the recorded run on sample.md, the list item `3 > 2` and the arrow in `->` come out with a raw `>`, although the other lines that contain `>` are escaped. Click the line that decides the text can be used as it is.',
      answerKey: { file: 'src/escape.rs', range: [fast, fast] },
      hints: ['The lines that were escaped also contain `&` or `<`. What does the check look for?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/escape.rs', line: fast, text: "    if !text.contains(['&', '<', '>']) {" },
        check: probeBin('use mdlite::escape::escape_html;', 'println!("{}", escape_html("5 > 3"));', '5 &gt; 3'),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-strings', 'rust-enums-match', 'rust-slices'],
      file: 'sample.md',
      prompt: 'The README says a line that starts with hashes but has no space after them is an ordinary paragraph. In the recorded run, the line `#hashtag is just a word, not a title.` of sample.md comes out as a heading. Click the function that recognises headings.',
      answerKey: { file: 'src/block.rs', name: 'parse_heading' },
      hints: ['The function counts the hashes at the start. What does it look at after them?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/block.rs', line: head, text: "    if level == 0 || level > 6 || !rest.starts_with(' ') {" },
        check: probeBin('use mdlite::render;', 'print!("{}", render("#hashtag"));\nprint!("{}", render("## Two words"));', '<p>#hashtag</p>\n<h2 id="two-words">Two words</h2>'),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-modules-cargo', 'rust-iterator-patterns', 'rust-strings'],
      file: 'src/lib.rs',
      prompt: 'The program is run on a file that contains only the line `# Hi`. Arrange these functions in the order in which each one is first entered.',
      answerKey: {
        steps: [
          { file: 'src/main.rs', name: 'main' },
          { file: 'src/lib.rs', name: 'render' },
          { file: 'src/block.rs', name: 'parse_blocks' },
          { file: 'src/block.rs', name: 'parse_heading' },
          { file: 'src/html.rs', name: 'render_blocks' },
          { file: 'src/toc.rs', name: 'id_for' },
          { file: 'src/inline.rs', name: 'render_inline' },
          { file: 'src/inline.rs', name: 'delimited' },
          { file: 'src/escape.rs', name: 'escape_html' },
        ],
      },
      hints: ['The blocks are all parsed before the first one is written, and the id of a heading is made before its text is rendered.'],
      difficulty: 4,
      verify: {
        trace: {
          args: ['hi.md'],
          files: { 'hi.md': '# Hi\n' },
          probes: [
            probe('src/main.rs', nth(MAIN, 'fn main() -> ExitCode {'), 'main'),
            probe('src/lib.rs', nth(LIB, 'pub fn render('), 'render'),
            probe('src/block.rs', nth(BLOCK, 'pub fn parse_blocks('), 'parse_blocks'),
            probe('src/block.rs', nth(BLOCK, 'fn parse_heading('), 'parse_heading'),
            probe('src/html.rs', nth(HTML, 'pub fn render_blocks('), 'render_blocks'),
            probe('src/toc.rs', nth(repoFile(ID, 'src/toc.rs'), '    pub fn id_for('), 'id_for'),
            probe('src/inline.rs', nth(INLINE, 'pub fn render_inline('), 'render_inline'),
            probe('src/inline.rs', nth(INLINE, 'fn delimited<'), 'delimited'),
            probe('src/escape.rs', nth(ESC, 'pub fn escape_html('), 'escape_html'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['rust-lifetimes', 'rust-lifetimes-deep', 'rust-slices'],
      file: 'src/block.rs',
      prompt: 'A caller parses a document into blocks inside an inner scope where the text lives, and uses the blocks after that scope has ended. What does the compiler say, and why?',
      choices: [
        'It compiles, because `Block` copies the lines it needs out of the text.',
        'It reports E0382: the text was moved into `parse_blocks`, so it cannot be used again.',
        'It reports E0597: the blocks hold references into the text, and the text is dropped at the end of the inner scope while the blocks are still used.',
        'It reports E0106: the function `parse_blocks` has a lifetime parameter that is missing from its signature.',
      ],
      answerKey: { correct: 2 },
      hints: ['Look at the lifetime on `Block<\'a>` and at what the fields of its variants hold.'],
      difficulty: 4,
      verify: {
        checks: [
          probeBin('use mdlite::block::parse_blocks;', 'let blocks;\n{\n    let text = String::from("# Hi");\n    blocks = parse_blocks(&text);\n}\nprintln!("{}", blocks.len());', undefined, { error: { code: 'E0597' } }),
          probeBin('use mdlite::block::parse_blocks;', 'let blocks;\nlet text = String::from("# Hi");\n{\n    blocks = parse_blocks(&text);\n}\nprintln!("{}", blocks.len());', '1'),
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['rust-performance', 'rust-strings', 'rust-slices'],
      file: 'src/escape.rs',
      prompt: 'The escaping function is called with three texts: `plain text`, `a & b` and `naïve`. For how many of the three does it hand back the input itself, without allocating a new string?',
      answerKey: { accept: ['2'], match: 'number' },
      hints: ['The return type is `Cow<str>`. Which of the texts contain a character that must be replaced?'],
      difficulty: 3,
      verify: {
        checks: [
          probeBin('use mdlite::escape::escape_html;\nuse std::borrow::Cow;', 'let flags: Vec<bool> = ["plain text", "a & b", "naïve"].iter().map(|s| matches!(escape_html(s), Cow::Borrowed(_))).collect();\nprintln!("{flags:?}");', '[true, false, true]'),
        ],
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['rust-lifetimes', 'rust-modules-cargo', 'rust-strings', 'rust-performance'],
      file: 'src/lib.rs',
      task: 'codebase-summary',
      prompt: 'Summarise this crate for a new maintainer: what each module is responsible for, how the text of a document travels to the HTML that is printed and which parts borrow it and which copy it, and which two rules of the README the current code breaks.',
      rubric: [
        { id: 'pipeline', point: 'Says render parses the text into blocks (block.rs) and then writes the blocks as HTML (html.rs), with inline.rs rendering the text inside a block and escape.rs escaping it; toc.rs makes unique heading ids and the table of contents.', weight: 2 },
        { id: 'borrow', point: 'Says Block<\'a> holds &str slices of the input, so parsing copies no text and the blocks cannot outlive the input, and that new strings are only built when writing HTML; escape_html returns a Cow that borrows the text when no change is needed.', weight: 2 },
        { id: 'tests', point: 'Says there are unit tests inside the modules and integration tests in tests/render.rs that render whole documents through the public functions.', weight: 1 },
        { id: 'heading', point: 'Says parse_heading counts leading hashes and only rejects levels 0 and above 6, so it never requires the space after the hashes: `#hashtag` becomes a heading although the README says it is a paragraph.', weight: 2 },
        { id: 'escape', point: 'Says the fast path of escape_html checks only for & and <, so text whose only special character is > is returned unescaped, although the README says every > becomes &gt;.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          pipeline: `src/lib.rs:${lineOf(LIB, 'pub fn render(')}-${lineOf(LIB, 'pub fn render(') + 2}, src/block.rs parse_blocks ${pbA}-${pbB}, src/html.rs render_blocks, src/inline.rs render_inline ${riA}-${riB}, src/toc.rs`,
          borrow: `src/block.rs:${lineOf(BLOCK, 'pub enum Block')} (Block<'a> with &'a str fields), src/escape.rs:${ehA}-${ehB} (Cow::Borrowed / Cow::Owned)`,
          tests: 'src/block.rs, src/inline.rs, src/escape.rs and src/toc.rs have #[cfg(test)] modules; tests/render.rs',
          heading: `src/block.rs:${head} inside parse_heading ${phA}-${phB}; the recorded run turns the #hashtag line into a heading`,
          escape: `src/escape.rs:${fast}; the recorded run leaves "3 > 2" and "->" unescaped`,
        },
      },
    },
  ],
};
