// Deferred item D-9 · checks for rust-reading-parsers. See ch0a.mjs for the key rules.
import { L, F, po, mcq, multi, sa, fb, fix } from '../lib.mjs';
import { readingSnippet, parserWith, parserFnsExport, listProg } from '../steps/d9.mjs';

const q = (text, code) => `${text}\n${F(code)}`;

const parserBad = parserWith('(1+2)*3').replace("let v = expr(t, i); *i += 1; return v;", 'let v = expr(t, i); return v;');
const minusFns = parserFnsExport.map((l) => (l.includes("== b'+'") ? "    while *i < t.len() && (t[*i] == b'+' || t[*i] == b'-') { let op = t[*i]; *i += 1; let r = term(t, i); if op == b'+' { v += r } else { v -= r } }" : l));
const minusProg = L(...minusFns, 'fn main() { println!("{}", expr(b"9-4+1", &mut 0)); }');
const cursorProg = L(...parserFnsExport, 'fn main() { let mut i = 0; expr(b"1+2)3", &mut i); println!("{i}"); }');
const listHole = listProg.replace('cur = self.nodes[i].next;', 'cur = self.nodes[i].___;');

export default [
  {
    concept: 'rust-reading-parsers',
    lesson: {
      mentalModel:
        'Two shapes that real crates use, read as a technique. A recursive-descent parser has one function per precedence level (loosest first: expr for +, term for *, atom for a digit or a parenthesis that restarts at expr), each calling the next level down for its operands and looping while it sees its own operator, and all share one cursor passed as &mut usize that ends at the first unused character. A loop that keeps a running value groups left to right; recursion on the right of - or / groups right to left, a classic bug. An index-linked list keeps its nodes in a Vec and links by Option<usize>; when reading it, check that every operation updates head, tail and both neighbours, that no link points at a removed slot, and that no reference into the Vec lives across a push (E0499).',
      snippet: readingSnippet,
      gotcha: 'A reference into the Vec of nodes blocks pushing to it (E0499): hold indices, not references.',
    },
    questions: [
      po('a', 1, 'The levels of this parser are expr, then term, then atom. What does it print?', parserWith('2*3+4'), ['term finishes 2*3 before expr adds.', 'atom reads a single digit.']),
      mcq(
        'b',
        2,
        q('This parser handles + and *. Which function must change so that `-` is accepted at the same level as `+`, as in 9-4+1?', parserWith('9-4+1')),
        ['expr', 'term', 'atom', 'main'],
        0,
        ['The operator belongs to the level that loops over it.', 'The level of + is the loosest one.'],
        { checks: [{ code: minusProg, output: '6' }] },
      ),
      sa(
        'c',
        2,
        q('After expr returns, `i` is the number of characters the parser used. What does this program print? (Answer with a number.)', cursorProg),
        ['3'],
        'number',
        ['A level stops at a character that is not its operator.', 'The text is 1+2)3.'],
        { checks: [{ code: cursorProg, output: '3' }] },
      ),
      po('d', 2, 'How operands are combined decides the grouping. What does this program show?', L('fn left(t: &[i64]) -> i64 {', '    let mut v = t[0];', '    for x in &t[1..] { v -= x; }', '    v', '}', 'fn right(t: &[i64]) -> i64 {', '    if t.len() == 1 { t[0] } else { t[0] - right(&t[1..]) }', '}', 'fn main() {', '    println!("{} {}", left(&[20, 5, 2]), right(&[20, 5, 2]));', '}'), ['left subtracts one operand after another.', 'right subtracts the result of the rest.']),
      fix(
        'e',
        3,
        'This parser should print 9 for (1+2)*3 but prints 3. Which one line should change?',
        parserBad,
        [12],
        { line: 12, text: "    if t[*i] == b'(' { *i += 1; let v = expr(t, i); *i += 1; return v; }" },
        '9',
        ['After the inner expression the cursor is still on a character.', 'The closing parenthesis must be consumed before returning.'],
      ),
      fb('f', 3, 'Fill the blank with the field that holds the index of the following node.', listHole, [['next']], '[3, 2, 1]', ['The loop follows the chain one node at a time.', 'Node has two fields: one is the value, the other is the link.']),
      multi(
        'g',
        3,
        'Which of these inputs does the parser of this lesson evaluate to 9?',
        ['(1+2)*3', '1+2*3', '3*(1+2)', '1+(2*4)', '(1+2*3)'],
        [0, 2, 3],
        ['Work out each as the parser does: tightest level first.', 'Parentheses start again at the loosest level.'],
        {
          checks: [
            { code: parserWith('(1+2)*3'), output: '9' },
            { code: parserWith('1+2*3'), output: '7' },
            { code: parserWith('3*(1+2)'), output: '9' },
            { code: parserWith('1+(2*4)'), output: '9' },
            { code: parserWith('(1+2*3)'), output: '7' },
          ],
        },
      ),
    ],
  },
];
