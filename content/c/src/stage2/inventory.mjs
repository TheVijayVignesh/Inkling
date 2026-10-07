import { drv } from '../stagelib.mjs';

const INV = ['"inventory.h"'];
export default {
  id: 'c-s2-inventory',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.c', 'inventory.c'], std: 'c17' },
  briefing: {
    about:
      'A small stock list for a workshop. An `Inventory` holds up to six `Item` records (name, kind, stock count, price in cents). `main.c` adds four items, sorts the list with `qsort` first by name and then by stock, prints both orders, and copies the cheapest item out by value.',
    files: [
      { path: 'inventory.h', role: 'The Item and Inventory types, the Kind enum, the comparator type and every declaration.' },
      { path: 'inventory.c', role: 'Adding items, the two comparators, sorting, the cheapest lookup and the kind labels.' },
      { path: 'main.c', role: 'Builds a sample list, sorts it twice and prints the result.' },
    ],
    lessons: ['c-structs', 'c-enums-unions', 'c-function-pointers', 'c-integers', 'c-headers-tu'],
    lookFor: [
      'Read both comparators next to the contract `qsort` expects: what the returned number must mean for less, equal and greater.',
      'In each comparator, write down the type of every value in the expression that is returned, and what that type does with a result below zero.',
      'Find every place an `Item` or `Inventory` is assigned or returned by value, and note what a copy of the `name` member contains.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['c-integers', 'c-function-pointers'],
      file: 'main.c',
      prompt: 'Run `main.c` in your head. Under the heading `by stock`, which item name is printed on the last row?',
      answerKey: { accept: ['bolt'], match: 'text' },
      hints: ['Work out what each comparator call returns for the first two stock values that `qsort` compares.', 'Subtracting one `unsigned` from a larger one wraps around instead of going negative.'],
      difficulty: 3,
      verify: { checks: [drv(INV, '  Inventory inv;\n  inv_init(&inv);\n  inv_add(&inv, "washer", KIND_PART, 3000000000u, 2);\n  inv_add(&inv, "hammer", KIND_TOOL, 12, 1599);\n  inv_add(&inv, "glue", KIND_CONSUMABLE, 40, 350);\n  inv_add(&inv, "bolt", KIND_PART, 250, 15);\n  inv_sort(&inv, inv_cmp_stock);\n  printf("%s\\n", inv.items[inv.count - 1].name);', 'bolt')] },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['c-function-pointers', 'c-structs'],
      file: 'main.c',
      prompt: 'Two items in a list have exactly the same name. What does the name comparator return for them, and what does `qsort` promise about their order afterwards?',
      choices: [
        'Zero, and `qsort` keeps them in their original order.',
        'Zero, and `qsort` may leave them in either order.',
        'A positive number, so the second item moves first.',
        'A negative number, so the first item stays first.',
      ],
      answerKey: { correct: 1 },
      hints: ['The comparator hands its result straight from the standard library string comparison.'],
      difficulty: 2,
      verify: {
        checks: [drv(INV, '  Item a = {"bolt", KIND_PART, 1, 5};\n  Item b = {"bolt", KIND_TOOL, 9, 7};\n  printf("%d\\n", inv_cmp_name(&a, &b));', '0')],
        reasoning: 'C17 7.22.5.2p4 (qsort): "If two elements compare as equal, their order in the resulting sorted array is unspecified." The check proves the comparator returns 0 for equal names.',
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['c-structs', 'c-strings'],
      file: 'inventory.c',
      prompt: 'Which statements about copying `Item` and `Inventory` values in this repo are true? Select all that apply.',
      choices: [
        'After `Item copy = inv->items[0];`, changing `copy.stock` also changes the stock inside the inventory.',
        'The `name` array inside an `Item` is copied byte for byte when the whole struct is assigned.',
        'Changing `copy.name[0]` on a copy leaves the name stored in the inventory unchanged.',
        'The value `inv_cheapest` returns is a copy, so editing it never changes the inventory.',
        'Assigning one `Inventory` to another copies every item slot, including slots past `count`.',
      ],
      answerKey: { correct: [1, 2, 3, 4] },
      hints: ['Ask whether the `name` member is a pointer or an array.'],
      difficulty: 4,
      verify: {
        checks: [
          drv(
            INV,
            '  Inventory a;\n  inv_init(&a);\n  inv_add(&a, "saw", KIND_TOOL, 3, 900);\n  Item copy = a.items[0];\n  copy.stock = 99;\n  copy.name[0] = \'S\';\n  Item c = inv_cheapest(&a);\n  c.price_cents = 1;\n  Inventory b = a;\n  b.items[0].stock = 7;\n  printf("%u %s %d %u %d\\n", a.items[0].stock, a.items[0].name, a.items[0].price_cents, b.items[0].stock, sizeof b == sizeof a);',
            '3 saw 900 7 1',
          ),
        ],
      },
    },
    {
      key: 'q4',
      type: 'click_line',
      concepts: ['c-integers', 'c-function-pointers'],
      file: 'main.c',
      prompt: 'The `by stock` listing puts an item with a huge stock first instead of last. Click the line, in the C file that holds the comparators, that makes the order wrong.',
      answerKey: { file: 'inventory.c', range: [32, 32] },
      hints: ['The cast hides where the wrap-around already happened.'],
      difficulty: 3,
      verify: {
        fix: { file: 'inventory.c', line: 32, text: '    return (x->stock > y->stock) - (x->stock < y->stock);' },
        check: drv(INV, '  Inventory inv;\n  inv_init(&inv);\n  inv_add(&inv, "washer", KIND_PART, 3000000000u, 2);\n  inv_add(&inv, "hammer", KIND_TOOL, 12, 1599);\n  inv_add(&inv, "bolt", KIND_PART, 250, 15);\n  inv_sort(&inv, inv_cmp_stock);\n  for (size_t i = 0; i < inv.count; i++) {\n    printf("%s ", inv.items[i].name);\n  }\n  printf("\\n");', 'hammer bolt washer'),
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['c-structs', 'c-function-pointers', 'c-integers'],
      file: 'inventory.c',
      task: 'explain-file',
      prompt: 'Explain how `inventory.c` stores items and sorts them: how an item is added and its name stored, how a comparator is chosen and used by the sort, and why one of the two orders in the sample output is wrong. Name the mechanism, not just the symptom.',
      rubric: [
        { id: 'add', point: 'Explains inv_add refuses a seventh item (returns -1) and copies the name with snprintf into the fixed 12-byte array, truncating long names and always terminating.', weight: 2 },
        { id: 'callback', point: 'Explains inv_sort passes a comparator function pointer to qsort, and the comparators receive const void * that they cast back to const Item *.', weight: 2 },
        { id: 'name', point: 'Explains inv_cmp_name returns the strcmp result (zero for equal names, so the order of equal items is unspecified).', weight: 1 },
        { id: 'wrap', point: 'Explains inv_cmp_stock subtracts two unsigned values, which wraps around instead of going negative, so a large stock is treated as smaller than a small one.', weight: 3 },
        { id: 'copy', point: 'Mentions inv_cheapest returns an Item by value, so the caller gets a copy.', weight: 1 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          add: 'inventory.c:11-21, inventory.h:9-17 (capacity 6, name[12], snprintf)',
          callback: 'inventory.c:23-37 (qsort with cmp, void * cast back)',
          name: 'inventory.c:23-27 (strcmp)',
          wrap: 'inventory.c:32 (unsigned subtraction cast to int), main.c output "by stock"',
          copy: 'inventory.c:39-47 (Item returned by value)',
        },
      },
    },
  ],
};
