// cpp-s3-lrucache: a list + hash map LRU cache with an RAII pin guard.
const PRE = '#include <iostream>\n#include <string>\n#include <type_traits>\n#include "lru_cache.hpp"\nint main() {\n';
const probe = (body) => ({ entries: ['probe.cpp', 'stats.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n        puts("\\n@@trace ${/(\w+)\(/.exec(from)[1]}");` });
const OUT = `a=1
order d a c
b cached 0
pinned e d c
c pins 1
after f e d
hits 1 misses 1 evictions 3`;

export default {
  id: 'cpp-s3-lrucache',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.cpp', 'stats.cpp'], std: 'c++23' },
  run: { output: OUT },
  briefing: {
    about: 'A least-recently-used cache. `LruCache<K, V>` keeps its entries in a `std::list`, most recently used first, and a `std::unordered_map` from key to list iterator for fast lookup. `get` moves a hit to the front with `splice`; `put` inserts at the front and evicts from the back while the cache is over capacity. A nested `Pin` object is an RAII guard: while it lives, its entry is skipped by eviction, and the cache may temporarily hold more than its capacity. `stats` counts hits, misses, inserts and evictions. `main.cpp` runs a short scenario. `CMakeLists.txt` compiles only `stats.cpp`, because the cache is a template.',
    files: [
      { path: 'lru_cache.hpp', role: 'The LruCache template and its nested Pin guard.' },
      { path: 'stats.hpp', role: 'The Stats counters and the describe declaration.' },
      { path: 'stats.cpp', role: 'describe: formats the counters as text.' },
      { path: 'main.cpp', role: 'A scenario: fill, hit, evict, pin, evict again, print statistics.' },
    ],
    lessons: ['cpp-class-templates', 'cpp-containers', 'cpp-iterators', 'cpp-raii', 'cpp-move', 'cpp-copy', 'cpp-cmake', 'cpp-lifetime'],
    lookFor: [
      'Which container owns each entry, and what the other container stores about it.',
      'How the map and the list refer to each other, and the list operations the cache calls.',
      'What a Pin changes when it is created, moved and destroyed, and what a moved-from Pin does.',
      'Why the copy operations of the cache are deleted.',
      'What `CMakeLists.txt` compiles, and why the template has no source file.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['cpp-class-templates', 'cpp-raii'],
      file: 'main.cpp',
      prompt: 'List the functions that start in the scenario, in the order each first starts: the entry point, the function that stores a value, the one that looks one up, the one that removes the least recent unprotected entry, the one that lists keys in recency order, the one that protects an entry from eviction, the one that reports how many protections an entry has, and the statistics formatter.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'lru_cache.hpp', name: 'put' }, { file: 'lru_cache.hpp', name: 'get' }, { file: 'lru_cache.hpp', name: 'evict_one' }, { file: 'lru_cache.hpp', name: 'keys_by_recency' }, { file: 'lru_cache.hpp', name: 'pin' }, { file: 'lru_cache.hpp', name: 'pin_count' }, { file: 'stats.cpp', name: 'describe' }] },
      hints: ['The first eviction happens when the fourth key is stored.'],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            { file: 'main.cpp', from: 'int main() {', to: 'int main() {\n    puts("\\n@@trace main");' },
            { file: 'lru_cache.hpp', from: '#include <cstddef>', to: '#include <cstddef>\n#include <cstdio>' },
            tp('lru_cache.hpp', '    void put(const K& key, V value) {'),
            tp('lru_cache.hpp', '    const V* get(const K& key) {'),
            tp('lru_cache.hpp', '    Pin pin(const K& key) {'),
            tp('lru_cache.hpp', '    int pin_count(const K& key) const {'),
            tp('lru_cache.hpp', '    std::vector<K> keys_by_recency() const {'),
            tp('lru_cache.hpp', '    bool evict_one() {'),
            { file: 'stats.cpp', from: '#include "stats.hpp"', to: '#include "stats.hpp"\n\n#include <cstdio>' },
            { file: 'stats.cpp', from: 'std::string describe(const Stats& stats) {', to: 'std::string describe(const Stats& stats) {\n    puts("\\n@@trace describe");' },
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['cpp-containers', 'cpp-iterators'],
      file: 'main.cpp',
      prompt: 'A cache of capacity 2 holds a and b. The value of a is overwritten, then a third key is stored. The cache drops a, although a was just used, and keeps b. Click the line that causes it.',
      answerKey: { file: 'lru_cache.hpp', range: [75, 76] },
      hints: ['Compare what a lookup hit does to the list with what overwriting an existing key does.'],
      difficulty: 3,
      verify: {
        fix: { file: 'lru_cache.hpp', line: 76, text: '            order_.splice(order_.begin(), order_, found->second);\n            return;' },
        check: { ...probe('    LruCache<std::string, int> cache(2);\n    cache.put("a", 1);\n    cache.put("b", 2);\n    cache.put("a", 10);\n    cache.put("c", 3);\n    for (const std::string& k : cache.keys_by_recency()) std::cout << k << " ";\n    std::cout << "\\n";'), output: 'c a' },
      },
    },
    {
      key: 'q3',
      type: 'multi_select',
      concepts: ['cpp-lifetime', 'cpp-iterators', 'cpp-containers'],
      file: 'lru_cache.hpp',
      prompt: 'A caller keeps `const int* p = cache.get("a");` Which statements are true? Select all that apply.',
      choices: [
        'p is still valid after further lookups of other keys, because a splice relinks list nodes without moving them.',
        'p is still valid after a store of a new key that evicts the entry for "a".',
        'p is still valid after more stores while a Pin on "a" exists, because a pinned entry is never evicted.',
        'p points into the unordered_map, so it is invalidated when the map rehashes.',
      ],
      answerKey: { correct: [0, 2] },
      hints: ['Find the container that owns the value, then ask which operations destroy its node.'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    LruCache<std::string, int> cache(2);\n    cache.put("a", 1);\n    cache.put("b", 2);\n    const int* p = cache.get("a");\n    cache.get("b");\n    cache.get("b");\n    std::cout << *p << " ";\n    auto guard = cache.pin("a");\n    cache.put("c", 3);\n    cache.put("d", 4);\n    cache.put("e", 5);\n    std::cout << *p << " " << cache.size() << "\\n";'), output: '1 1 2' },
        ],
        reasoning: 'Statement 2 is false: the entry is erased from the list, so p dangles and reading it is undefined behaviour (not run). Statement 4 is false: the map stores list iterators; the value lives in the list node ([list.ops] splice keeps pointers and references valid, [unord.req] rehash does not touch list nodes).',
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['cpp-iterators', 'cpp-class-templates'],
      file: 'lru_cache.hpp',
      prompt: 'The copy constructor and copy assignment of `LruCache` are deleted. What is the reason?',
      choices: [
        'Copying a std::list is not allowed.',
        'Deleting the copy operations makes the class faster.',
        'The class has a user-declared destructor.',
        'A copy would duplicate the unordered_map, whose iterators would still refer to the original\'s list, so the copy would hold iterators into another object\'s nodes.',
      ],
      answerKey: { correct: 3 },
      hints: ['What does `index_` store as its mapped value?'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    using Cache = LruCache<int, int>;\n    std::cout << std::is_copy_constructible_v<Cache> << std::is_copy_assignable_v<Cache> << std::is_move_constructible_v<Cache> << "\\n";'), output: '000' },
        ],
        reasoning: 'lru_cache.hpp:24-26 declares the copy operations deleted with a comment; declaring them also suppresses the implicit move operations, which the trait line above shows (000).',
      },
    },
    {
      key: 'q5',
      type: 'short_answer',
      concepts: ['cpp-move', 'cpp-raii'],
      file: 'lru_cache.hpp',
      prompt: 'Code pins the key "c", then moves that Pin into a second Pin object and keeps the second one. What is the pin count of "c" while the second Pin lives, and what is it after the second Pin goes out of scope? Write the two numbers separated by a space.',
      answerKey: { accept: ['1 0'], match: 'exact' },
      hints: ['What does the move constructor do to the source Pin?'],
      difficulty: 3,
      verify: {
        checks: [
          { ...probe('    LruCache<std::string, int> cache(3);\n    cache.put("c", 3);\n    {\n        auto first = cache.pin("c");\n        auto second = std::move(first);\n        std::cout << cache.pin_count("c") << " ";\n    }\n    std::cout << cache.pin_count("c") << "\\n";'), output: '1 0' },
        ],
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['cpp-containers', 'cpp-raii', 'cpp-iterators'],
      file: 'main.cpp',
      task: 'data-flow',
      graderContext: [{ file: 'main.cpp', name: 'main' }, { file: 'lru_cache.hpp', name: 'put' }, { file: 'lru_cache.hpp', name: 'evict_one' }, { file: 'lru_cache.hpp', name: 'get' }],
      prompt: 'Follow what happens to the list, the map and the statistics when a new key is stored into a full cache whose least recently used entry is pinned. Say which entry is evicted, what happens if every entry is pinned, and how a later lookup changes the order.',
      rubric: [
        { id: 'insert', point: 'put pushes the new entry to the front of the list and adds an index entry holding the list iterator of that entry; the insert counter grows.', weight: 2 },
        { id: 'over', point: 'While the list is larger than the capacity, put calls evict_one.', weight: 1 },
        { id: 'scan', point: 'evict_one walks the list from the back and removes the first entry whose pin count is zero, erasing it from the map by key and from the list; the eviction counter grows. With the least recent entry pinned, the next older unpinned entry is removed.', weight: 3 },
        { id: 'allpinned', point: 'If every entry is pinned, evict_one returns false, the loop ends, and the cache temporarily holds more than its capacity.', weight: 2 },
        { id: 'get', point: 'get finds the iterator in the map, splices that node to the front of the list (no copy, iterators stay valid) and counts a hit; a miss only counts a miss.', weight: 2 },
      ],
      hints: [],
      difficulty: 4,
      verify: {
        evidence: {
          insert: 'lru_cache.hpp:78-80 push_front, index_.emplace(key, order_.begin()), ++stats_.inserts.',
          over: 'lru_cache.hpp:81 while (order_.size() > capacity_ && evict_one()).',
          scan: 'lru_cache.hpp:115-126 evict_one scans from end() backwards, skips pins != 0; main.cpp output "pinned e d c" shows a evicted while c is pinned.',
          allpinned: 'lru_cache.hpp:125 return false; the while loop at line 81 stops on false.',
          get: 'lru_cache.hpp:60-69 find, splice, ++hits; misses at 62-64.',
        },
      },
    },
  ],
};
