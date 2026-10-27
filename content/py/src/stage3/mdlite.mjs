import { drv, probe, repoFile } from '../stagelib.mjs';

const INL = 'from mdlite.inline import render_inline';
const REN = 'from mdlite.render import RENDERERS, render_document';
const inline = repoFile('py-s3-mdlite', 'mdlite/inline.py');
const NO_STASH = inline.replace('    result = CODE.sub(stash, result)', '    result = CODE.sub(lambda m: f"<code>{m.group(1)}</code>", result)');
const SUMMARY = '5 words, 3 distinct; top: red=3, blue=1, green=1';

export default {
  id: 'py-s3-mdlite',
  stage: 3,
  sizeTier: 'medium',
  run: { entry: 'main.py', args: ['docs/sample.md', '--toc', '--stats'] },
  briefing: {
    about:
      'A converter from a Markdown subset to HTML. A generator reads the text line by line with a small state machine and yields blocks (headings, paragraphs, lists, quotes, code, rules); regular expressions handle bold, italic, code and links inside a block; a dict of renderers turns each block kind into HTML. A table of contents and word statistics read the same blocks. `main.py` is an argparse command line that converts `docs/sample.md`; `tests/test_mdlite.py` has sixteen unittest cases.',
    files: [
      { path: 'main.py', role: 'Command line: reads the file, prints the HTML, and optionally the table of contents and statistics.' },
      { path: 'mdlite/__init__.py', role: 'Empty file that makes `mdlite` a package.' },
      { path: 'mdlite/blocks.py', role: 'The Block dataclass, line classification and the generator that splits text into blocks.' },
      { path: 'mdlite/inline.py', role: 'Escaping and the regular expressions for code, bold, italic and links.' },
      { path: 'mdlite/render.py', role: 'A registering decorator, one renderer per block kind, and render_document.' },
      { path: 'mdlite/toc.py', role: 'Anchors and a lazily built table of contents.' },
      { path: 'mdlite/stats.py', role: 'Word counts with a Counter and a one-line summary.' },
      { path: 'tests/test_mdlite.py', role: 'Unit tests for inline markup, block splitting, the table of contents and statistics.' },
      { path: 'docs/sample.md', role: 'The sample document: headings, lists, a quote, a rule and a code block.' },
    ],
    lessons: ['py-generators', 'py-regex', 'py-parsers-cli', 'py-collections', 'py-decorators', 'py-scope-closures', 'py-formatting', 'py-files-formats'],
    lookFor: [
      'Walk the lines of `docs/sample.md` through the splitter and write down, after each line, the current kind and the pending lines.',
      'List every place a block is yielded and the situation that makes it happen.',
      'For each regular expression, write one string it matches and one it must not; note which rule runs first and why.',
      'Compare the HTML the program prints with the file and with what each test covers.',
      'Find which functions are generators and which of them run only when the caller asks for the next item.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['py-generators', 'py-parsers-cli', 'py-modules', 'py-collections'],
      file: 'main.py',
      prompt: 'Run the repo with its run arguments. List the functions defined in `mdlite/toc.py`, in `mdlite/stats.py` and in the module that splits text with a line-by-line state machine, once each, in the order each first starts.',
      answerKey: {
        steps: [
          { file: 'mdlite/toc.py', name: 'render_toc' },
          { file: 'mdlite/toc.py', name: 'headings' },
          { file: 'mdlite/blocks.py', name: 'blocks' },
          { file: 'mdlite/toc.py', name: 'anchor' },
          { file: 'mdlite/blocks.py', name: 'classify' },
          { file: 'mdlite/stats.py', name: 'summary' },
          { file: 'mdlite/stats.py', name: 'word_counts' },
        ],
      },
      hints: ['The body of a generator function does not start until the first item is requested.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            probe('mdlite/toc.py', 'def anchor(title):', 'anchor'),
            probe('mdlite/toc.py', 'def headings(text):', 'headings'),
            probe('mdlite/toc.py', 'def render_toc(text):', 'render_toc'),
            probe('mdlite/blocks.py', 'def classify(line):', 'classify'),
            probe('mdlite/blocks.py', 'def blocks(text):', 'blocks'),
            probe('mdlite/stats.py', 'def word_counts(text):', 'word_counts'),
            probe('mdlite/stats.py', 'def summary(text, top=3):', 'summary'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['py-generators', 'py-parsers-cli'],
      file: 'docs/sample.md',
      prompt: 'The printed HTML stops after the `Next steps` heading: the final list of the file, with its two items, is missing, and its words are missing from the statistics too. Click the line that decides whether the last collected block is emitted at the end of the text.',
      answerKey: { file: 'mdlite/blocks.py', range: [72, 72] },
      hints: ['The loop only emits a block when a later line ends it. What emits the last one?'],
      difficulty: 4,
      verify: {
        fix: { file: 'mdlite/blocks.py', line: 72, text: '    if pending:' },
        check: drv(REN, 'print(render_document("intro\\n\\n- a\\n- b"))\nprint(render_document("- x\\n\\n1. y"))', '<p>intro</p>\n<ul><li>a</li><li>b</li></ul>\n<ul><li>x</li></ul>\n<ol><li>y</li></ol>'),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['py-regex', 'py-scope-closures'],
      file: 'mdlite/inline.py',
      prompt: '`render_inline` replaces each code span with a numbered placeholder before the bold and italic rules run, and puts the saved HTML back at the end. What would go wrong without that step?',
      choices: [
        'The code span would lose its backticks and be shown as plain text.',
        'The `saved` list would grow without limit and the program would run out of memory.',
        'The link rule would stop matching URLs that contain a question mark.',
        'Markup characters inside a code span, such as `**x**`, would be turned into tags instead of staying literal.',
      ],
      answerKey: { correct: 3 },
      hints: ['Run the text `**x**` in backticks through a version of the function that wraps the code span immediately.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(INL, 'print(render_inline("`**x**` and **y**"))', '<code>**x**</code> and <strong>y</strong>'),
          drv(INL, 'print(render_inline("`**x**` and **y**"))', '<code><strong>x</strong></code> and <strong>y</strong>', { files: { 'mdlite/inline.py': NO_STASH } }),
        ],
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['py-generators', 'py-decorators', 'py-collections'],
      file: 'mdlite/render.py',
      prompt: 'Which statements about the generators, the decorator and the counter in this package are true? Select all that apply.',
      choices: [
        '`headings(text)` returns a generator: asking for its first item reads only as much of the text as it needs to find the first heading.',
        '`most_common` in `summary` lists words with equal counts in the order they were first counted.',
        'The `renderer` decorator returns the function it was given, so `render_list` can also be called directly, and `RENDERERS` is filled when the module is imported.',
        '`blocks(text)` reads the whole text and builds a list of blocks before it returns its first one.',
        '`render_document` builds the `RENDERERS` dict again on every call.',
      ],
      answerKey: { correct: [0, 1, 2] },
      hints: ['Print `type(...)`, call `next` once, and check `RENDERERS` before any document is rendered.'],
      difficulty: 4,
      verify: {
        checks: [
          drv('from mdlite.toc import headings', 'g = headings("# A\\n\\ntext\\n\\n## B\\n\\n")\nprint(type(g).__name__, next(g), list(g))', "generator (1, 'A', 'a') [(2, 'B', 'b')]"),
          drv('from mdlite.stats import word_counts', 'print(word_counts("b a b a c\\n\\n").most_common(3))', "[('b', 2), ('a', 2), ('c', 1)]"),
          drv(REN, 'from mdlite.render import render_list\nprint(sorted(RENDERERS), render_list is RENDERERS["list"])', "['code', 'heading', 'list', 'olist', 'paragraph', 'quote', 'rule'] True"),
          drv('from mdlite.blocks import blocks', 'g = blocks("a\\n\\nb\\n\\n")\nfirst = next(g)\nprint(first.lines, [b.lines for b in g])', "['a'] [['b']]"),
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['py-collections', 'py-generators'],
      file: 'mdlite/stats.py',
      prompt: 'Type exactly what `summary` returns for a document that holds the paragraph `red blue red` and, after a blank line, the paragraph `red green`, each followed by a blank line.',
      answerKey: { accept: [SUMMARY], match: 'exact' },
      hints: ['Words are counted per paragraph line; the top three come from `most_common`, ties in first-seen order.'],
      difficulty: 3,
      verify: { checks: [drv('from mdlite.stats import summary', 'print(summary("red blue red\\n\\nred green\\n\\n"))', SUMMARY)] },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['py-generators', 'py-regex', 'py-parsers-cli'],
      file: 'mdlite/blocks.py',
      task: 'data-flow',
      prompt: 'Follow the two lines `- first item` and `- second item with [a link](https://example.org/a?x=1&y=2)` of the sample document from the generator that splits the text until they appear in the output as one `<ul>`: how they are classified and collected, when the block is yielded, how the renderer is chosen, and what happens to the `&` in the address. Then say why the last list of the file does not appear.',
      graderContext: [
        { file: 'mdlite/blocks.py', name: 'blocks' },
        { file: 'mdlite/blocks.py', name: 'classify' },
        { file: 'mdlite/render.py', name: 'render_document' },
        { file: 'mdlite/render.py', name: 'render_list' },
        { file: 'mdlite/inline.py', name: 'render_inline' },
      ],
      rubric: [
        { id: 'collect', point: 'Explains classify gives each list line the kind "list" and its text without the marker; blocks appends the text to pending while the kind stays the same, and starts a new block only when the kind changes.', weight: 2 },
        { id: 'yield', point: 'Explains the list block is yielded when a blank line (or a line of a different kind) ends it, and blocks is a generator, so render_document receives it only when it asks for the next item.', weight: 2 },
        { id: 'dispatch', point: 'Explains render_document looks up RENDERERS[block.kind], a dict filled at import time by the renderer decorator, and render_list wraps each line in li inside ul after calling render_inline.', weight: 2 },
        { id: 'inline', point: 'Explains render_inline escapes HTML first (so & becomes &amp;), then applies the code, bold, italic and link patterns, and the link pattern builds the anchor tag with the escaped address.', weight: 1 },
        { id: 'tail', point: 'Explains the final flush after the loop is guarded by kind == "paragraph", so a document that ends with a list (or quote, or open code block) and no blank line loses its last block.', weight: 3 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          collect: 'mdlite/blocks.py:21-28 (classify), 66-71',
          yield: 'mdlite/blocks.py:49-53, 67-70 and mdlite/render.py:67 (generator expression over blocks(text))',
          dispatch: 'mdlite/render.py:12-19 (renderer), 33-36 (render_list), 67',
          inline: 'mdlite/inline.py:13-26 (escape, then CODE, BOLD, ITALIC, LINK)',
          tail: 'mdlite/blocks.py:72-73 and the missing "add tables / add images" list in the program output',
        },
      },
    },
  ],
};
