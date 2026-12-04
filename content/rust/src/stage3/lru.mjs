import { lineOf, probe, probeBin, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s3-lru';
const CACHE = repoFile(ID, 'src/cache.rs');
const LIST = repoFile(ID, 'src/list.rs');
const SCRIPT = repoFile(ID, 'src/script.rs');
const MAIN = repoFile(ID, 'src/main.rs');
const nth = (text, s) => text.split('\n')[lineOf(text, s) - 1];

const tail = lineOf(LIST, 'None => self.tail = next,');
const evictLine = lineOf(CACHE, 'let evicted = if self.chain.len() >= self.capacity');
const [putA, putB] = spanOf(CACHE, 'pub fn put(');
const [detA, detB] = spanOf(LIST, 'fn detach(');
const [evA, evB] = spanOf(CACHE, 'fn evict(');

const chain = (body, output, extra) => probeBin('use lru::list::Chain;', body, output, extra);
const cache = (body, output, extra) => probeBin('use lru::LruCache;', `let mut c = LruCache::new(2);\nc.put(1, "a");\nc.put(2, "b");\n${body}`, output, extra);

export default {
  id: ID,
  stage: 3,
  sizeTier: 'medium',
  runs: [
    { mode: 'run', args: ['update.script'], output: 'put a=1\nput b=2\nput b=3 (evicted a=1)\nshow [b] 1/2\nget a -> miss\nstats hits 0, misses 1, evictions 1' },
    { mode: 'run', args: ['churn.script'], output: 'put a=1\nput b=2\nput c=3 (evicted a=1)\nput d=4\nput e=5\nshow [e, d, c, b] 4/2\nstats hits 0, misses 0, evictions 1' },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A least-recently-used cache written from parts. `LruCache<K, V>` finds an entry through a `HashMap` from key to slot number, and keeps the order of use in a `Chain`, a doubly linked list whose links are indexes into a `Vec` instead of pointers. When the cache is full, the entry used longest ago is evicted. A small script language and a command-line runner let you try it: `put`, `get` and `show` lines. The README lists the rules. The Study console shows two scripts, `update.script` and `churn.script`, and the tests.',
    files: [
      { path: 'src/lib.rs', role: 'Declares the modules and re-exports `LruCache` and `Stats`.' },
      { path: 'src/list.rs', role: '`Chain`: the index-linked list, with slot reuse, reordering, removal and an iterator, and its unit tests.' },
      { path: 'src/cache.rs', role: '`LruCache`: the hash map plus chain, `get`, `peek`, `put`, eviction and key order.' },
      { path: 'src/stats.rs', role: 'Hit, miss and eviction counters and the hit rate.' },
      { path: 'src/script.rs', role: 'Parses and runs the script language against a cache of strings and builds its printed output.' },
      { path: 'src/main.rs', role: 'Reads a script file and prints the output or the error.' },
      { path: 'tests/cache.rs', role: 'Integration tests of the public cache API.' },
      { path: 'tests/script.rs', role: 'Integration tests of the script runner and its errors.' },
    ],
    lessons: ['rust-generics', 'rust-collections', 'rust-option', 'rust-lifetimes', 'rust-borrowing', 'rust-modules-cargo', 'rust-testing'],
    lookFor: [
      'Draw the chain and the map after each command of one script, and compare your drawing with the recorded output line by line.',
      'Check every rule of the README against the one function that is responsible for it, and note what the tests do not exercise.',
      'List the places where a link, an index or a pointer to an end of the chain is updated, and ask whether each of them also updates the other end.',
      'Notice which methods take `&self` and which `&mut self`, and what the returned references say about how long the cache is borrowed.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-option', 'rust-generics', 'rust-collections'],
      file: 'churn.script',
      prompt: 'On churn.script the cache has room for two entries, yet the recorded run ends with four. Only the first insertion of a new key evicts anything, and every later one finds nothing to evict. Click the line that leaves the chain without a back end after an entry has been unlinked from it.',
      answerKey: { file: 'src/list.rs', range: [tail, tail] },
      hints: ['Compare the two `match` blocks that unlink a node: one repairs the front, the other repairs the back.'],
      difficulty: 4,
      verify: {
        fix: { file: 'src/list.rs', line: tail, text: '            None => self.tail = prev,' },
        check: chain('let mut chain = Chain::new();\nchain.push_front("a", 1);\nchain.push_front("b", 2);\nchain.push_front("c", 3);\nprintln!("{:?} {:?}", chain.pop_back(), chain.pop_back());', 'Some(("a", 1)) Some(("b", 2))'),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-option', 'rust-collections'],
      file: 'update.script',
      prompt: 'The README says that storing a key that is already in the cache evicts nothing. On update.script the second store of key b removes the entry for a. Click the function that makes the cache evict before it has looked whether the key is already there.',
      answerKey: { file: 'src/cache.rs', name: 'put' },
      hints: ['The cache is full, so the first statement of the function evicts. What does it know about the key at that moment?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/cache.rs', line: evictLine, text: '        let evicted = if self.chain.len() >= self.capacity && !self.index.contains_key(&key) { self.evict() } else { None };' },
        check: cache('println!("{:?}", c.put(2, "z"));\nprintln!("{:?}", c.keys().collect::<Vec<_>>());', 'None\n[2, 1]'),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-modules-cargo', 'rust-collections', 'rust-option'],
      file: 'src/main.rs',
      prompt: 'The program is started on a script that sets the capacity to 1 and then stores two different keys. Arrange these functions in the order in which each one is first entered.',
      answerKey: {
        steps: [
          { file: 'src/main.rs', name: 'main' },
          { file: 'src/script.rs', name: 'run' },
          { file: 'src/cache.rs', name: 'put' },
          { file: 'src/list.rs', name: 'push_front' },
          { file: 'src/list.rs', name: 'attach_front' },
          { file: 'src/cache.rs', name: 'evict' },
          { file: 'src/list.rs', name: 'pop_back' },
          { file: 'src/list.rs', name: 'remove' },
          { file: 'src/list.rs', name: 'detach' },
        ],
      },
      hints: ['The first key goes into an empty cache. The second one finds it full, and the eviction happens before the second key is placed.'],
      difficulty: 4,
      verify: {
        trace: {
          args: ['trace.script'],
          files: { 'trace.script': 'capacity 1\nput a 1\nput b 2\n' },
          probes: [
            probe('src/main.rs', nth(MAIN, 'fn main() -> ExitCode {'), 'main'),
            probe('src/script.rs', nth(SCRIPT, 'pub fn run('), 'run'),
            probe('src/cache.rs', nth(CACHE, '    pub fn put('), 'put'),
            probe('src/list.rs', nth(LIST, '    pub fn push_front('), 'push_front'),
            probe('src/list.rs', nth(LIST, '    fn attach_front('), 'attach_front'),
            probe('src/cache.rs', nth(CACHE, '    fn evict('), 'evict'),
            probe('src/list.rs', nth(LIST, '    pub fn pop_back('), 'pop_back'),
            probe('src/list.rs', nth(LIST, '    pub fn remove('), 'remove'),
            probe('src/list.rs', nth(LIST, '    fn detach('), 'detach'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['rust-collections', 'rust-option'],
      file: 'src/cache.rs',
      prompt: 'On update.script the cache is full when key b is stored the second time, and the recorded run shows `put b=3 (evicted a=1)` and then `show [b] 1/2`. What exactly happens inside the cache?',
      choices: [
        'The eviction runs first and removes the least recently used entry, a. Then the lookup finds b, updates its value in place and moves it to the front.',
        'The lookup of b fails, so a second entry for b is pushed to the front and the oldest entry, a, is evicted to make room.',
        'The old entry for b is removed and inserted again, which frees a slot and pushes a out of the chain.',
        'The cache evicts a because a was not read since it was stored, and b is left as it was, so its value stays 2.',
      ],
      answerKey: { correct: 0 },
      hints: ['Read the output again: `show` lists one entry, and the value that `get` would now find for b is the new one.'],
      difficulty: 4,
      verify: {
        checks: [
          { args: ['update.script'], contains: 'show [b] 1/2' },
          cache('c.put(2, "z");\nprintln!("{:?} {:?}", c.peek(&2), c.peek(&1));', 'Some("z") None'),
        ],
      },
    },
    {
      key: 'q5',
      type: 'multi_select',
      concepts: ['rust-borrowing', 'rust-lifetimes', 'rust-generics'],
      file: 'src/cache.rs',
      prompt: 'In a test, `c` is an `LruCache<i32, &str>` that holds two entries. Which of these snippets compile? Select all that apply.',
      choices: [
        'Keeping the results of two `peek` calls and printing both afterwards.',
        'Keeping the results of two `get` calls and printing both afterwards.',
        'Collecting `keys()` into a vector, then calling `len()` while the vector is still used.',
        'Calling `keys()`, then `put`, then using the iterator.',
        'Reading `len()` into a variable, then calling `put`, then printing both.',
      ],
      answerKey: { correct: [0, 2, 4] },
      hints: ['Look at `&self` and `&mut self` in the signatures, and at what the returned reference or iterator borrows from.'],
      difficulty: 4,
      verify: {
        checks: [
          cache('let one = c.peek(&1);\nlet two = c.peek(&2);\nprintln!("{:?} {:?}", one, two);', 'Some("a") Some("b")'),
          cache('let one = c.get(&1);\nlet two = c.get(&2);\nprintln!("{:?} {:?}", one, two);', undefined, { error: { code: 'E0499' } }),
          cache('let keys: Vec<&i32> = c.keys().collect();\nprintln!("{} {:?}", c.len(), keys);', '2 [2, 1]'),
          cache('let keys = c.keys();\nc.put(3, "c");\nprintln!("{}", keys.count());', undefined, { error: { code: 'E0502' } }),
          cache('let n = c.len();\nc.put(3, "c");\nprintln!("{n} {}", c.len());', '2 2'),
        ],
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['rust-collections', 'rust-option', 'rust-generics', 'rust-borrowing'],
      file: 'src/cache.rs',
      task: 'data-flow',
      prompt: 'Follow what happens when a new key is stored in a full cache: which structures are read and changed, in which order, and what keeps the hash map and the chain consistent with each other. Then explain where the code breaks the rules of the README for storing a key that already exists and for repeated evictions.',
      graderContext: [
        { file: 'src/cache.rs', name: 'put' },
        { file: 'src/cache.rs', name: 'evict' },
        { file: 'src/list.rs', name: 'push_front' },
        { file: 'src/list.rs', name: 'pop_back' },
        { file: 'src/list.rs', name: 'detach' },
      ],
      rubric: [
        { id: 'evict', point: 'Says put first evicts when the length has reached the capacity: evict asks the chain to pop_back, which removes the node at the tail and frees its slot, then removes the returned key from the hash map and counts the eviction.', weight: 2 },
        { id: 'insert', point: 'Says the new entry is pushed to the front of the chain (reusing a freed slot if there is one), the slot index it returns is stored in the hash map under the key, which is why the key is cloned: the map and the chain each own one copy.', weight: 2 },
        { id: 'sync', point: 'Says the map holds key to slot index and the chain holds the order and the values, so every removal from the chain must be matched by a removal from the map, and every slot index stays valid while its entry exists.', weight: 1 },
        { id: 'update', point: 'Says put evicts before it checks whether the key is already in the map, so storing an existing key in a full cache evicts the least recently used entry (possibly the key itself) although the README says nothing is evicted.', weight: 2 },
        { id: 'tail', point: 'Says detach assigns tail = next (always None at that point) instead of prev when the node is the last one, so after the first removal from the back the chain has no tail, pop_back returns None and later evictions do nothing; the cache grows past its capacity.', weight: 3 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          evict: `src/cache.rs:${evA}-${evB} (evict), src/list.rs:${lineOf(LIST, 'pub fn pop_back(')}-${lineOf(LIST, 'pub fn pop_back(') + 3} and remove`,
          insert: `src/cache.rs:${putA}-${putB} (push_front(key.clone(), value), index.insert(key, idx)); src/list.rs push_front`,
          sync: `src/cache.rs:${evA}-${evB} (index.remove(&key)) and the doc of Chain in src/list.rs (indexes stay valid)`,
          update: `src/cache.rs:${evictLine} inside put ${putA}-${putB}; the recorded run on update.script shows "put b=3 (evicted a=1)"`,
          tail: `src/list.rs:${tail} inside detach ${detA}-${detB}; the recorded run on churn.script ends with "show [e, d, c, b] 4/2"`,
        },
      },
    },
  ],
};
