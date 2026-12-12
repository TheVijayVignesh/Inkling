// Deferred item D-9 · rust-reading-parsers: a reading lesson for the two shapes the Stage 3 repos use (rust-s3-calc: recursive descent and
// precedence; rust-s3-lru: a list linked by indices). Every program is compiled and run by the build. Facts: the Rust Book chapter on
// enums and Vec, the error index (E0499).
import { L, guess, explain, watch, gotcha, recap, book, errorCode } from '../lib.mjs';

export const sources = {
  'rust-reading-parsers': [book('ch08-01-vectors.html', 'Storing lists of values with vectors'), book('ch15-01-box.html', 'Using Box<T> (the cons list)'), errorCode('E0499', 'two mutable borrows at once')],
};

const parserFns = [
  'fn expr(t: &[u8], i: &mut usize) -> i64 {',
  '    let mut v = term(t, i);',
  '    while *i < t.len() && t[*i] == b\'+\' { *i += 1; v += term(t, i); }',
  '    v',
  '}',
  'fn term(t: &[u8], i: &mut usize) -> i64 {',
  '    let mut v = atom(t, i);',
  '    while *i < t.len() && t[*i] == b\'*\' { *i += 1; v *= atom(t, i); }',
  '    v',
  '}',
  'fn atom(t: &[u8], i: &mut usize) -> i64 {',
  '    if t[*i] == b\'(\' { *i += 1; let v = expr(t, i); *i += 1; return v; }',
  '    *i += 1;',
  '    (t[*i - 1] - b\'0\') as i64',
  '}',
];
export const parserWith = (input) => L(...parserFns, `fn main() { println!("{}", expr(b"${input}", &mut 0)); }`);
export const parserFnsExport = parserFns;
export const readingSnippet = parserWith('(1+2)*3');
export const listProg = L(
  'struct Node { val: i32, next: Option<usize> }',
  'struct List { nodes: Vec<Node>, head: Option<usize> }',
  'impl List {',
  '    fn push_front(&mut self, val: i32) {',
  '        self.nodes.push(Node { val, next: self.head });',
  '        self.head = Some(self.nodes.len() - 1);',
  '    }',
  '    fn to_vec(&self) -> Vec<i32> {',
  '        let (mut out, mut cur) = (vec![], self.head);',
  '        while let Some(i) = cur { out.push(self.nodes[i].val); cur = self.nodes[i].next; }',
  '        out',
  '    }',
  '}',
  'fn main() { let mut l = List { nodes: vec![], head: None }; for v in 1..=3 { l.push_front(v); } println!("{:?}", l.to_vec()); }',
);
export const rpArenaBorrow = L('struct Node { val: i32, next: Option<usize> }', 'fn main() {', '    let mut nodes = vec![Node { val: 1, next: None }];', '    let first = &mut nodes[0];', '    nodes.push(Node { val: 2, next: None });', '    first.next = Some(1);', '    println!("{} {}", nodes.len(), nodes[0].val);', '}');

export default {
  'rust-reading-parsers': [
    guess(
      'A guess first. This is a recursive-descent calculator: one function per level, and a position `i` shared by all of them. What does it print for `1+2*3`?',
      parserWith('1+2*3'),
      ['7', '9', '6', 'It panics'],
      0,
      '`expr` handles `+` and calls `term` for each operand, and `term` handles `*` and calls `atom`. So in `1+2*3` the operands of `+` are `1` and the whole term `2*3`: the multiplication is finished first, 1 + 6 = 7. The level that is called deepest binds tightest: that is how precedence is written without any table.',
      '7',
    ),
    explain(
      'Reading it: one function per level, one shared cursor',
      'To read a parser, find the levels and the cursor. Here there are three levels, from loosest to tightest: `expr` (`+`), `term` (`*`) and `atom` (a digit, or a parenthesis that starts again at `expr`). Each function first calls the next level down for its left operand, then loops while it sees its own operator. All of them advance the same `i` (passed as `&mut usize`), so when a function returns, `i` points at the first character it did not use. Adding an operator is adding or editing one level.',
      parserWith('2*(3+4)'),
      '14',
    ),
    explain(
      'Loop or recursion: associativity',
      'The shape of the loop decides how equal operators group. A loop that keeps the running value (`v -= x` for each next operand) is left-associative: `10 - 4 - 3` is `(10 - 4) - 3`, which is 3. If the function instead calls itself for the rest (`first - rest(...)`), the grouping becomes `10 - (4 - 3)`, which is 9, a classic bug in hand-written parsers. In a parser you are reading, check how each level combines its operands: the recursion on the right of `-` or `/` is where the trouble starts.',
      L('fn left(t: &[i64]) -> i64 {', '    let mut v = t[0];', '    for x in &t[1..] { v -= x; }', '    v', '}', 'fn right(t: &[i64]) -> i64 {', '    if t.len() == 1 { t[0] } else { t[0] - right(&t[1..]) }', '}', 'fn main() {', '    println!("{} {}", left(&[10, 4, 3]), right(&[10, 4, 3]));', '}'),
      '3 9',
    ),
    explain(
      'A list linked by indices',
      'A singly linked list of `Box`es is easy, but a list whose nodes are pointed at from two sides (a doubly linked list, a graph) cannot be built from `Box` or `&` alone: each node would need two owners, or two references the borrow checker cannot reconcile. The usual answer is an arena: all nodes live in one `Vec<Node>`, and a link is the index of another node, as `Option<usize>` (None is the end). Reading such code, find the fields that name the ends (`head`, and `tail` in a doubly linked list) and every place that changes a link. `push_front` stores the old head in the new node and makes the new index the head, so the list reads newest first.',
      listProg,
      '[3, 2, 1]',
    ),
    explain(
      'What to check in index-linked code',
      'An index is only a number, so nothing stops it from being stale. Check four things. First, each operation updates every field that depends on it: pushing to an empty list must set both `head` and `tail`; removing the last node must reset both. Second, links on both sides of a removed node are repaired (`prev.next` and `next.prev`). Third, a removed slot is either never reused or put on a free list, so no link still points at it. Fourth, a returned `&` into the Vec is gone before the Vec is pushed to.',
    ),
    watch(
      'Follow the snippet. `expr` calls `term`, which calls `atom`; `atom` sees `(`, skips it, and starts again at `expr`, which reads 1, sees +, reads 2, stops at `)` and returns 3. `atom` skips the `)` and gives 3 back to `term`, which now sees `*` and multiplies by the next atom, 3. The result is 9, and `i` ends at 7, the length of the input.',
      '9',
    ),
    gotcha(
      'Indices avoid pointers, but a reference into the Vec still borrows the whole Vec. Holding `&mut nodes[0]` while calling `nodes.push` is E0499, "cannot borrow `nodes` as mutable more than once": the push might move every node. Work with indices (`nodes[i].next = Some(j)`) and finish with a reference before the next push.',
      rpArenaBorrow,
      undefined,
      { code: 'E0499', line: 5 },
    ),
    recap(
      'To read a recursive-descent parser: list the levels (loosest first), find the shared cursor, and see which operator each loop handles.',
      'The deepest function called binds tightest; a loop over operands groups left to right, recursion on the right gives right-to-left.',
      'An index-linked list keeps nodes in a Vec and links by Option<usize>; check every operation updates head, tail and both neighbours.',
      'A reference into the Vec blocks pushes to it (E0499): hold indices, not references.',
    ),
  ],
};
