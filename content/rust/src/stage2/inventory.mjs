import { lineOf, probe, probeTest, repoFile, spanOf } from '../stagelib.mjs';

const ID = 'rust-s2-inventory';
const MAIN = repoFile(ID, 'src/main.rs');
const STOCK = repoFile(ID, 'stock.csv');
const sig = (s) => MAIN.split('\n')[lineOf(MAIN, s) - 1];

const byName = lineOf(MAIN, 'SortKey::Name => items.sort_by(');
const mul = lineOf(MAIN, 'u64::from(self.qty() * self.price())');
const best = lineOf(MAIN, 'items.iter().max_by_key(');
const [repA, repB] = spanOf(MAIN, 'fn report(');
const [pstA, pstB] = spanOf(MAIN, 'fn parse_stock(');
const group = lineOf(MAIN, 'let mut by_category');
const lowLine = lineOf(MAIN, 'let running_low');

const ITEM = 'let make = |name: &str| Item { sku: String::new(), name: name.into(), category: "t".into(), qty: 1, price: 1 };';
// The two items that tie for the highest stock value, swapped in the file.
const swapped = STOCK.replace('T-100,Anvil,tools,4,12000\n', '').replace('T-103,Drill press,tools,1,48000\n', 'T-103,Drill press,tools,1,48000\nT-100,Anvil,tools,4,12000\n');

export default {
  id: ID,
  stage: 2,
  sizeTier: 'small',
  runs: [
    { mode: 'run', args: ['stock.csv'], output: "== hardware ==\nH-201  Cable ties      90 x     1.99 =     179.10\nH-200  bolt M8        500 x     0.25 =     125.00\nH-202  nut M8         450 x     0.18 =      81.00\n                                subtotal 385.10\n== paint ==\nP-300  Paint 5L         3 x    32.00 =      96.00\nP-301  brush           25 x     4.50 =     112.50\n                                subtotal 208.50\n== tools ==\nT-100  Anvil            4 x   120.00 =     480.00\nT-103  Drill press      1 x   480.00 =     480.00\nT-102  Wrench set       7 x    45.00 =     315.00\nT-101  hammer          12 x    18.50 =     222.00\n                               subtotal 1497.00\nTotal: 2090.60 in 9 items\nLow stock (under 5): Anvil (4), Drill press (1), Paint 5L (3)\nMost valuable: Drill press (480.00)" },
    { mode: 'run', args: ['big.csv'], panic: 'attempt to multiply with overflow' },
    { mode: 'test' },
  ],
  briefing: {
    about:
      'A stock report. It reads a CSV file of items (sku, name, category, quantity, price in cents), sorts them, groups them by category and prints each item with its value, a subtotal per category, the total, the items running low and the most valuable item. `--sort` and `--low` change the order and the threshold. The README states the rules. The Study console shows a run on `stock.csv`, a run on `big.csv` that ends in a panic, and the unit tests.',
    files: [
      { path: 'src/main.rs', role: 'The whole program: the item type and the `Priced` trait, option and CSV parsing, sorting, the report and unit tests.' },
    ],
    lessons: ['rust-structs', 'rust-traits', 'rust-collections', 'rust-iterator-patterns', 'rust-numbers', 'rust-borrowing', 'rust-option'],
    lookFor: [
      'Compare each rule of the README with the recorded run on stock.csv, line by line, including the order of the items.',
      'Find every arithmetic operation on money and quantities, and write down the type of each operand and of the result.',
      'Ask what each iterator method does when several elements are equal, and which of them you would see in the output.',
      'Follow what `report` borrows from its `items` argument and how long each borrow lives.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['rust-strings', 'rust-iterator-patterns'],
      file: 'README.md',
      prompt: 'The README says the default order ignores capital letters, but in the recorded run on stock.csv `hammer` is listed after `Wrench set` and `bolt M8` after `Cable ties`. Click the line that compares the names.',
      answerKey: { file: 'src/main.rs', range: [byName, byName] },
      hints: ['Compare the two strings "Z" and "a" with `cmp`: which is smaller?'],
      difficulty: 2,
      verify: {
        fix: { file: 'src/main.rs', line: byName, text: '        SortKey::Name => items.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase())),' },
        check: probeTest(`${ITEM}\nlet mut items = vec![make("bolt"), make("Cable"), make("anvil")];\nsort_items(&mut items, SortKey::Name);\nprintln!("probe {:?}", items.iter().map(|i| i.name.as_str()).collect::<Vec<_>>());`, { contains: 'probe ["anvil", "bolt", "Cable"]' }),
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['rust-numbers', 'rust-traits'],
      file: 'big.csv',
      prompt: 'The README says stock values never wrap or panic, but running the program on big.csv stops with "attempt to multiply with overflow". Click the function that contains the multiplication that overflows.',
      answerKey: { file: 'src/main.rs', name: 'value' },
      hints: ['In which type is the multiplication done, and when is the result widened?'],
      difficulty: 3,
      verify: {
        fix: { file: 'src/main.rs', line: mul, text: '        u64::from(self.qty()) * u64::from(self.price())' },
        check: probeTest('let big = Item { sku: String::new(), name: "beam".into(), category: "t".into(), qty: 100_000, price: 50_000 };\nprintln!("probe {}", big.value());', { contains: 'probe 5000000000' }),
      },
    },
    {
      key: 'q3',
      type: 'ordered_trace',
      concepts: ['rust-traits', 'rust-iterator-patterns', 'rust-result'],
      file: 'src/main.rs',
      prompt: 'The program is started on stock.csv with the default options. Put these functions in the order in which each one is first entered.',
      answerKey: { steps: ['main', 'run', 'parse_options', 'parse_stock', 'parse_line', 'sort_items', 'report', 'money', 'value'].map((name) => ({ file: 'src/main.rs', name })) },
      hints: ['In the first row of the report, the arguments of `format!` are evaluated from left to right.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            probe('src/main.rs', sig('fn main() -> ExitCode {'), 'main'),
            probe('src/main.rs', sig('fn run('), 'run'),
            probe('src/main.rs', sig('fn parse_options('), 'parse_options'),
            probe('src/main.rs', sig('fn parse_stock('), 'parse_stock'),
            probe('src/main.rs', sig('fn parse_line('), 'parse_line'),
            probe('src/main.rs', sig('fn sort_items('), 'sort_items'),
            probe('src/main.rs', sig('fn report('), 'report'),
            probe('src/main.rs', sig('fn money('), 'money'),
            probe('src/main.rs', sig('    fn value('), 'value'),
          ],
        },
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['rust-iterator-patterns', 'rust-option'],
      file: 'src/main.rs',
      prompt: 'In the recorded run on stock.csv, Anvil and Drill press both have a stock value of 480.00, and the report names Drill press as the most valuable item. Why Drill press and not Anvil?',
      choices: [
        'When several elements are equally large, `max_by_key` returns the first of them, and the list is sorted so that Drill press is first.',
        'The report breaks ties alphabetically, and "Drill press" is alphabetically after "Anvil".',
        'The report breaks ties by quantity, and Drill press has the smaller quantity.',
        'When several elements are equally large, `max_by_key` returns the last of them, and Drill press comes after Anvil in the sorted list.',
      ],
      answerKey: { correct: 3 },
      hints: ['Put the two lines in the other order in the file and sort by value, which keeps equal items in file order.'],
      difficulty: 4,
      verify: {
        checks: [
          { args: ['stock.csv'], contains: 'Most valuable: Drill press (480.00)' },
          { args: ['stock.csv', '--sort', 'value'], files: { 'stock.csv': swapped }, contains: 'Most valuable: Anvil (480.00)' },
        ],
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['rust-structs', 'rust-traits', 'rust-collections', 'rust-numbers'],
      file: 'src/main.rs',
      task: 'explain-file',
      prompt: 'Explain how main.rs turns a CSV file into the printed report: how the lines become items and where a bad line is reported, how the `Priced` trait values an item, how `report` groups and totals the items and picks the low-stock and most valuable lines, and where two of its results can come out wrong.',
      rubric: [
        { id: 'parse', point: 'Says parse_stock skips the header, ignores blank lines and maps every remaining line through parse_line, which splits on commas into five fields (an error naming the line number for a wrong field count or a non-number), and collect() into Result<Vec<Item>, _> stops at the first error.', weight: 1 },
        { id: 'trait', point: 'Says Priced gives anything with qty() and price() a default value() method, and Item implements it by returning its fields.', weight: 1 },
        { id: 'report', point: 'Says report groups references to the items in a BTreeMap<&str, Vec<&Item>> keyed by category (so categories come out in order and nothing is copied), prints each item with its value, a subtotal per category and the total, lists the items under the threshold and takes the most valuable with max_by_key, an Option turned into text with unwrap_or_else.', weight: 2 },
        { id: 'sort', point: 'Says the name sort compares the strings directly, so every capital letter sorts before every lower-case letter (Wrench set before hammer); the README promises case-insensitive order, which needs to_lowercase on both sides.', weight: 2 },
        { id: 'overflow', point: 'Says value() multiplies two u32 numbers and only then widens the product to u64, so a large quantity times a large price overflows u32 (a panic in a debug build, a wrong number in release); each factor must be converted to u64 before the multiplication.', weight: 3 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          parse: `src/main.rs:${pstA}-${pstB} (skip(1), the blank-line filter, parse_line, collect into Result) and parse_line right above it`,
          trait: `src/main.rs:${lineOf(MAIN, 'trait Priced')}-${lineOf(MAIN, 'impl Priced for Item') + 8} (the trait with its default value() and the impl for Item)`,
          report: `src/main.rs:${repA}-${repB} (by_category at ${group}, the subtotals, the low-stock list at ${lowLine}, max_by_key at ${best})`,
          sort: `src/main.rs:${byName}; the recorded run lists "hammer" after "Wrench set"`,
          overflow: `src/main.rs:${mul}; the recorded run on big.csv panics with "attempt to multiply with overflow"`,
        },
      },
    },
  ],
};
