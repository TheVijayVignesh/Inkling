// cpp-s2-inventory: stock records with a class, optional, map and const accessors.
const PRE = '#include <iostream>\n#include "inventory.hpp"\nint main() {\n    Inventory inv;\n    inv.add({"B-10", "bolt", 120, 5});\n    inv.add({"N-20", "nut", 80, 3});\n    inv.add({"W-30", "washer", 15, 2});\n';
const probe = (body, extra = {}) => ({ entries: ['probe.cpp', 'inventory.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' }, ...extra });
const constCall = (call) => probe(`    const Inventory& view = inv;\n    ${call}\n`);

export default {
  id: 'cpp-s2-inventory',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.cpp', 'inventory.cpp'], std: 'c++23' },
  run: { output: 'cannot remove 100 nuts\nB-10 bolt x150 @6c\nN-20 nut x80 @3c\nW-30 out of stock\nvalue 1140c\nlow N-20' },
  briefing: {
    about: 'A stock list for a small parts shop. `Inventory` keeps one `Item` per SKU in a `std::map`, so SKUs come out in sorted order. It can add stock (merging with an existing SKU), remove stock, look an item up in three ways, total the value and list low-stock SKUs. `main.cpp` builds a small inventory and prints a report.',
    files: [
      { path: 'inventory.hpp', role: 'The Item struct and the Inventory class declaration.' },
      { path: 'inventory.cpp', role: 'The member functions of Inventory.' },
      { path: 'main.cpp', role: 'Builds an inventory and prints the report.' },
    ],
    lessons: ['cpp-classes', 'cpp-const', 'cpp-containers', 'cpp-vocab-types', 'cpp-references'],
    lookFor: [
      'Which accessors hand back a copy, which hand back a pointer into the map, and which can be called on a const object.',
      'Every place the map is searched, and whether it uses `find` or `operator[]`.',
      'What `remove` does to the entry when the stock reaches exactly zero.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'multi_select',
      concepts: ['cpp-const', 'cpp-classes'],
      file: 'inventory.hpp',
      prompt: 'A function receives `const Inventory& view`. Which of these calls on `view` compile? Select all that apply.',
      choices: ['view.find("B-10")', 'view.lookup("B-10")', 'view.quantity("B-10")', 'view.total_value_cents()', 'view.add({"X-1", "gasket", 1, 9})'],
      answerKey: { correct: [0, 1, 3] },
      hints: ['A member function can be called on a const object only if its declaration ends in const.'],
      difficulty: 2,
      verify: {
        checks: [
          { ...constCall('std::cout << view.find("B-10").has_value() << "\\n";'), output: '1' },
          { ...constCall('std::cout << (view.lookup("B-10") != nullptr) << "\\n";'), output: '1' },
          { ...constCall('std::cout << view.total_value_cents() << "\\n";'), output: '870' },
          { ...constCall('std::cout << view.quantity("B-10") << "\\n";'), error: true },
          { ...constCall('view.add({"X-1", "gasket", 1, 9});'), error: true },
        ],
      },
    },
    {
      key: 'q2',
      type: 'mcq',
      concepts: ['cpp-containers', 'cpp-references'],
      file: 'main.cpp',
      prompt: 'Three items are in the inventory. A caller asks for the stock of the SKU `Z-99`, which was never added, and then reads the number of SKUs. What does the inventory report?',
      choices: [
        'Three SKUs: asking about a missing SKU does not change the map.',
        'Four SKUs: the stock query inserted an entry for `Z-99` with zero stock.',
        'Three SKUs now, but a later `lookup("Z-99")` returns a null pointer.',
        'The program stops, because `Z-99` is not in the map.',
      ],
      answerKey: { correct: 1 },
      hints: ['Compare how `quantity` searches the map with how `find` and `lookup` do.'],
      difficulty: 3,
      verify: {
        checks: [
          { ...probe('    int q = inv.quantity("Z-99");\n    std::cout << q << " " << inv.size() << " " << (inv.lookup("Z-99") != nullptr) << "\\n";'), output: '0 4 1' },
        ],
      },
    },
    {
      key: 'q3',
      type: 'click_line',
      concepts: ['cpp-containers', 'cpp-vocab-types'],
      file: 'inventory.hpp',
      prompt: 'A report counts distinct SKUs after a stock check on a part the shop never sold, and the count comes out one too high. Click the line that causes it.',
      answerKey: { file: 'inventory.cpp', range: [39, 39] },
      hints: ['One of the three ways of searching the map inserts on a miss.'],
      difficulty: 3,
      verify: {
        fix: { file: 'inventory.cpp', line: 39, text: '    const Item* item = lookup(sku);\n    return item ? item->quantity : 0;' },
        check: { ...probe('    inv.quantity("Z-99");\n    std::cout << inv.size() << "\\n";'), output: '3' },
      },
    },
    {
      key: 'q4',
      type: 'ordered_trace',
      concepts: ['cpp-classes', 'cpp-containers'],
      file: 'main.cpp',
      prompt: 'List the functions that run for the report, in the order each first starts, beginning with the program entry point. Include only the entry point and the Inventory member functions it calls.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'inventory.cpp', name: 'add' }, { file: 'inventory.cpp', name: 'remove' }, { file: 'inventory.cpp', name: 'lookup' }, { file: 'inventory.cpp', name: 'total_value_cents' }, { file: 'inventory.cpp', name: 'low_stock' }] },
      hints: [],
      difficulty: 2,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: 'int main() {', to: 'int main() {\n    puts("@@trace main");' },
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            { file: 'inventory.cpp', from: '#include "inventory.hpp"', to: '#include "inventory.hpp"\n#include <cstdio>' },
            { file: 'inventory.cpp', from: 'void Inventory::add(const Item& item) {', to: 'void Inventory::add(const Item& item) {\n    puts("@@trace add");' },
            { file: 'inventory.cpp', from: 'bool Inventory::remove(const std::string& sku, int count) {', to: 'bool Inventory::remove(const std::string& sku, int count) {\n    puts("@@trace remove");' },
            { file: 'inventory.cpp', from: 'const Item* Inventory::lookup(const std::string& sku) const {', to: 'const Item* Inventory::lookup(const std::string& sku) const {\n    puts("@@trace lookup");' },
            { file: 'inventory.cpp', from: 'int Inventory::total_value_cents() const {', to: 'int Inventory::total_value_cents() const {\n    puts("@@trace total_value_cents");' },
            { file: 'inventory.cpp', from: 'std::vector<std::string> Inventory::low_stock(int threshold) const {', to: 'std::vector<std::string> Inventory::low_stock(int threshold) const {\n    puts("@@trace low_stock");' },
          ],
        },
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['cpp-containers', 'cpp-const', 'cpp-references'],
      file: 'inventory.cpp',
      task: 'explain-function',
      prompt: 'Explain what the stock-query function does to the map when it is given a SKU that was never added, why a SKU that exists is not affected, and how you would change the function so it cannot grow the map. Say what the declaration in the header would tell a caller about it.',
      rubric: [
        { id: 'inserts', point: 'On a missing key, `operator[]` default-constructs an Item and inserts it into the map, then returns a reference to it.', weight: 3 },
        { id: 'size', point: 'So the map gains a phantom entry (empty name, zero stock, zero price) and the SKU count grows by one.', weight: 2 },
        { id: 'existing', point: 'For an existing key `operator[]` returns a reference to the stored Item, so nothing is inserted and the result is correct.', weight: 2 },
        { id: 'fix', point: 'Use `find` (or `lookup`) and return 0 when the SKU is absent; this does not modify the map.', weight: 2 },
        { id: 'const', point: 'The function is not declared const because it can modify the map; a non-inserting version could be const and callable on a const Inventory.', weight: 1 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          inserts: 'inventory.cpp:38-40 `items_[sku].quantity` on a std::map; see the q2 check (size 3 to 4).',
          size: 'q2 check output "0 4 1": quantity 0, size 4, lookup finds the phantom entry.',
          existing: 'items_[sku] with an existing key returns the stored Item (add inserts B-10 once).',
          fix: 'q3 fix check: using lookup keeps size 3.',
          const: 'inventory.hpp:23 declares `int quantity(const std::string& sku);` without const; q1 check shows it does not compile on a const reference.',
        },
      },
    },
  ],
};
