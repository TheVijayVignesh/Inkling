import { drv, probe, repoFile, unit } from '../stagelib.mjs';

const LEX = 'from jinjalite.lexer import tokenize';
const REN = 'from jinjalite.render import render';
const lexer = repoFile('py-s3-jinjalite', 'jinjalite/lexer.py');
const GREEDY = lexer.replace('(?P<var>.*?)', '(?P<var>.*)');
const ARGS = ['templates/report.tpl', 'data/context.json'];
const BAD_LINE = "error: bad for tag: 'x in' (line 1)";

export default {
  id: 'py-s3-jinjalite',
  stage: 3,
  sizeTier: 'medium',
  run: { entry: 'main.py', args: ARGS },
  briefing: {
    about:
      'A template engine in miniature. The lexer splits text into text, `{{ variable | filter }}` and `{% block %}` tokens, the parser builds a tree of dataclass nodes (Text, Var, For, If), and the renderer walks the tree with a scope of variables. `main.py` is an argparse command line that renders `templates/report.tpl` with `data/context.json`; `tests/test_render.py` holds twelve unittest cases.',
    files: [
      { path: 'main.py', role: 'Command line: parses arguments, reads the template and the JSON context, prints the result or an error.' },
      { path: 'jinjalite/__init__.py', role: 'Empty file that makes `jinjalite` a package.' },
      { path: 'jinjalite/errors.py', role: 'TemplateError and its two subclasses, with an optional line number.' },
      { path: 'jinjalite/lexer.py', role: 'The tag regular expression, the Token dataclass and tokenize.' },
      { path: 'jinjalite/parser.py', role: 'Node dataclasses and the Parser class that builds them from tokens.' },
      { path: 'jinjalite/filters.py', role: 'A decorator that registers filters in a dict, the filters, and apply.' },
      { path: 'jinjalite/render.py', role: 'Name lookup, tests, and the match statement that renders each node type.' },
      { path: 'tests/test_render.py', role: 'Unit tests for the lexer, the renderer and the error paths.' },
      { path: 'templates/report.tpl', role: 'The sample template: a loop, a condition and filters.' },
      { path: 'data/context.json', role: 'The sample variables.' },
    ],
    lessons: ['py-regex', 'py-dataclasses-enum', 'py-match', 'py-decorators', 'py-scope-closures', 'py-exception-design', 'py-parsers-cli', 'py-modules'],
    lookFor: [
      'Follow one template line through the three stages and write the tokens, then the nodes, then the text it becomes.',
      'List the exception classes and the places that raise each, and which of them `main.py` turns into an exit status.',
      'In `render.py`, mark where a scope is created and where names are written into it.',
      'Read the tests and write which behaviours they pin down and which they leave open.',
      'Check how `register` stores a filter and what the caller of `apply` receives.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['py-parsers-cli', 'py-modules', 'py-dataclasses-enum'],
      file: 'main.py',
      prompt: 'Start at the command line run in `main.py` and list the functions of the lexer, parser and renderer modules (in the `jinjalite` package) that run, once each, in the order each first starts.',
      answerKey: {
        steps: [
          { file: 'jinjalite/render.py', name: 'render' },
          { file: 'jinjalite/parser.py', name: 'parse' },
          { file: 'jinjalite/lexer.py', name: 'tokenize' },
          { file: 'jinjalite/lexer.py', name: 'line_of' },
          { file: 'jinjalite/lexer.py', name: 'check_text' },
          { file: 'jinjalite/parser.py', name: '__init__' },
          { file: 'jinjalite/parser.py', name: 'parse_until' },
          { file: 'jinjalite/parser.py', name: 'parse_var' },
          { file: 'jinjalite/parser.py', name: 'parse_block' },
          { file: 'jinjalite/render.py', name: 'render_nodes' },
          { file: 'jinjalite/render.py', name: 'lookup' },
          { file: 'jinjalite/render.py', name: 'evaluate' },
          { file: 'jinjalite/render.py', name: 'operand' },
        ],
      },
      hints: ['In `render`, the argument is evaluated before the walk starts.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            probe('jinjalite/lexer.py', 'def tokenize(source):', 'tokenize'),
            probe('jinjalite/lexer.py', 'def line_of(source, index):', 'line_of'),
            probe('jinjalite/lexer.py', 'def check_text(value, line):', 'check_text'),
            probe('jinjalite/parser.py', '    def __init__(self, tokens):', '__init__'),
            probe('jinjalite/parser.py', '    def parse_until(self, stops):', 'parse_until'),
            probe('jinjalite/parser.py', '    def parse_var(self, token):', 'parse_var'),
            probe('jinjalite/parser.py', '    def parse_block(self, word, rest, token):', 'parse_block'),
            probe('jinjalite/parser.py', 'def parse(source):', 'parse'),
            probe('jinjalite/render.py', 'def lookup(expr, scope):', 'lookup'),
            probe('jinjalite/render.py', 'def operand(text, scope):', 'operand'),
            probe('jinjalite/render.py', 'def evaluate(test, scope):', 'evaluate'),
            probe('jinjalite/render.py', 'def render_nodes(nodes, scope):', 'render_nodes'),
            probe('jinjalite/render.py', 'def render(source, context):', 'render'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['py-names-objects', 'py-scope-closures', 'py-mutability'],
      file: 'templates/report.tpl',
      prompt: 'The rendered report ends the team list and then prints `Signed: Linus`, although the owner variable holds `ada lovelace`. Click the line in the Python code that lets a loop variable overwrite a name outside the loop.',
      answerKey: { file: 'jinjalite/render.py', range: [56, 57] },
      hints: ['Ask what the right-hand side of that assignment refers to: a new mapping or the one that already exists?'],
      difficulty: 4,
      verify: {
        fix: { file: 'jinjalite/render.py', line: 56, text: '                    inner = scope.new_child()' },
        check: drv(REN, 'print(render("{{ n }}:{% for n in xs %}{{ n }}{% endfor %}:{{ n }}", {"n": "x", "xs": [1, 2]}))', 'x:12:x'),
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['py-regex'],
      file: 'jinjalite/lexer.py',
      prompt: 'In `TAG`, the variable part is `(?P<var>.*?)`. Suppose it were `(?P<var>.*)`. What would happen to the template `{{ a }}-{{ b }}`?',
      choices: [
        'Nothing would change, because `?` only affects patterns used with `re.DOTALL`.',
        'The lexer would raise a syntax error because the second `}}` has no opening.',
        'Both variables would render, but the `-` between them would be lost.',
        'The two variables would be merged into one token whose text is `a }}-{{ b`, and rendering would fail on an undefined name.',
      ],
      answerKey: { correct: 3 },
      hints: ['Greedy repetition takes as much as it can and gives back only what the rest of the pattern needs.'],
      difficulty: 3,
      verify: {
        checks: [
          drv(LEX, 'print([(t.kind, t.value) for t in tokenize("{{ a }}-{{ b }}")])', "[('var', 'a }}-{{ b')]", { files: { 'jinjalite/lexer.py': GREEDY } }),
          drv(REN, 'render("{{ a }}-{{ b }}", {"a": 1, "b": 2})', undefined, { files: { 'jinjalite/lexer.py': GREEDY }, error: { type: 'UndefinedError', contains: 'is not defined' } }),
          drv(REN, 'print(render("{{ a }}-{{ b }}", {"a": 1, "b": 2}))', '1-2'),
          unit('tests/test_render.py', { files: { 'jinjalite/lexer.py': GREEDY }, exit: 1, stderr: 'FAILED (failures=1)' }),
          unit('tests/test_render.py', { stderr: 'Ran 12 tests' }),
        ],
      },
    },
    {
      key: 'q4',
      type: 'multi_select',
      concepts: ['py-dataclasses-enum', 'py-decorators', 'py-match', 'py-names-objects'],
      file: 'jinjalite/filters.py',
      prompt: 'Which statements about the dataclasses and the filter decorator are true? Select all that apply.',
      choices: [
        'Assigning to a field of a `Token` raises an error, because the dataclass is frozen.',
        'Two `Var` nodes built without filters get separate `filters` lists, because the field uses a factory.',
        '`FILTERS["upper"].__name__` is "upper", because the wrapper is decorated with `wraps`.',
        'Calling `upper(None)` raises `AttributeError`, because `None` has no `upper` method.',
        'A `match` case such as `Var(expr=expr)` only works because `Var` defines `__match_args__` by hand.',
      ],
      answerKey: { correct: [0, 1, 2] },
      hints: ['Try each statement in a driver that imports the module.'],
      difficulty: 4,
      verify: {
        checks: [
          drv('from jinjalite.lexer import Token', 't = Token("text", "x", 1)\ntry:\n    t.value = "y"\nexcept AttributeError as err:\n    print(type(err).__name__)', 'FrozenInstanceError'),
          drv('from jinjalite.parser import Var', 'print(Var("a").filters is Var("b").filters, Var.__match_args__)', "False ('expr', 'filters')"),
          drv('from jinjalite import filters', 'print(filters.FILTERS["upper"].__name__, repr(filters.upper(None)), filters.upper is filters.FILTERS["upper"])', "upper '' True"),
        ],
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['py-exception-design', 'py-exceptions', 'py-dunder', 'py-parsers-cli'],
      file: 'main.py',
      prompt: 'A file `bad.tpl` holds the single line `{% for x in %}`. Type the whole line that `python main.py bad.tpl data/context.json` writes to standard error.',
      answerKey: { accept: [BAD_LINE], match: 'exact' },
      hints: ['Find which function raises first, what text it puts in the message, and how `main` prints it.'],
      difficulty: 4,
      verify: { checks: [{ files: { 'bad.tpl': '{% for x in %}\n' }, args: ['bad.tpl', 'data/context.json'], exit: 1, stderr: BAD_LINE }] },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['py-parsers-cli', 'py-dataclasses-enum', 'py-scope-closures'],
      file: 'jinjalite/render.py',
      task: 'data-flow',
      prompt: 'Follow the template `{% for n in team %}{{ n | upper }}{% endfor %}` from the call to `render` until the string comes back: how it is split into tokens, how the tree is built, how the loop and the filter are carried out, and where the loop variable lives while the body runs and afterwards.',
      graderContext: [
        { file: 'jinjalite/render.py', name: 'render' },
        { file: 'jinjalite/render.py', name: 'render_nodes' },
        { file: 'jinjalite/parser.py', name: 'parse_until' },
        { file: 'jinjalite/parser.py', name: 'parse_block' },
        { file: 'jinjalite/lexer.py', name: 'tokenize' },
        { file: 'jinjalite/filters.py', name: 'apply' },
      ],
      rubric: [
        { id: 'lex', point: 'Explains tokenize uses the TAG regular expression to find variable and block tags, producing block, var and block tokens with no text between them.', weight: 1 },
        { id: 'tree', point: 'Explains parse_until turns tokens into nodes: parse_block sees the for block, calls parse_until again for the body until endfor, and returns a For node holding the body as a list with a Var node that has the filter name upper.', weight: 2 },
        { id: 'walk', point: 'Explains render_nodes matches each node by class with a match statement; for a For node it looks up team in the scope and runs the body once per item.', weight: 2 },
        { id: 'filter', point: 'Explains a Var node is looked up, then each filter name is applied through apply, which finds the wrapper registered in FILTERS by the register decorator and returns its result as text.', weight: 2 },
        { id: 'scope', point: 'Explains the loop sets its variable by writing into the same ChainMap that render created (inner = scope, no new child), so the name stays defined after the loop and replaces an outer variable of the same name.', weight: 3 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          lex: 'jinjalite/lexer.py:8, 30-46',
          tree: 'jinjalite/parser.py:39-56 (parse_until), 64-80 (parse_block "for" case), 58-62 (parse_var)',
          walk: 'jinjalite/render.py:43-62 (match node, For case 54-58)',
          filter: 'jinjalite/render.py:49-53 and jinjalite/filters.py:10-23, 26-28, 51-57',
          scope: 'jinjalite/render.py:56-58 and 65-67; main.py output "Signed: Linus"',
        },
      },
    },
  ],
};
