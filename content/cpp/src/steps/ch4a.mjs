// C++ Chapter 4, part 1: containers and iterators (WP-CPP-456). Every sample is compiled and run by build-stage1.mjs
// (-std=c++23 -fno-exceptions). Unordered containers are never printed in their own order.
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-containers': [
    cppref('cpp/container/map', 'std::map'),
    cppref('cpp/container/unordered_map', 'std::unordered_map'),
    cppref('cpp/container', 'Containers library (iterator invalidation table)'),
    cpg('slcon2-prefer-using-stl-vector-by-default-unless-you-have-a-reason-to-use-a-different-container', 'SL.con.2: prefer std::vector by default'),
  ],
  'cpp-iterators': [
    cppref('cpp/iterator', 'Iterator library (categories)'),
    cppref('cpp/language/range-for', 'Range-based for loop'),
    cppref('cpp/iterator/distance', 'std::distance'),
    cpg('es71-prefer-a-range-for-statement-to-a-for-statement-when-there-is-a-choice', 'ES.71: prefer a range-for statement'),
  ],
};

export default {
  // ---------------------------------------------------------------- containers
  'cpp-containers': [
    guess(
      'How many entries does the map hold when the program ends, and what is printed?',
      cpp`
#include <iostream>
#include <map>
#include <string>
int main() {
  std::map<std::string, int> stock;
  stock["pear"] = 4;
  if (stock["plum"] > 0) std::cout << "have plum\n";
  std::cout << stock.size() << '\n';
}`,
      ['1, and nothing else is printed before it', '2, printed alone', '2, after "have plum"'],
      1,
      '2',
      'Reading `stock["plum"]` with `[]` creates the entry with a value of 0, so the map now has two entries and the condition is false.',
    ),
    explain(
      'map and set keep their keys sorted',
      "`std::map<K, V>` stores unique keys in sorted order (by `<`), each with a value; `std::set<K>` stores just the keys. Iterating visits keys in ascending order, and each element is a `std::pair<const K, V>`: the key is `const`, so you cannot change it. Containers hold copies of their elements. Coming from Python: a dict keeps insertion order, a `std::map` keeps key order.",
      cpp`
#include <iostream>
#include <map>
#include <set>
#include <string>
int main() {
  std::map<std::string, int> count;
  for (std::string w : {"pear", "fig", "pear", "apple", "fig", "pear"}) count[w]++;
  for (const auto& [word, n] : count) std::cout << word << '=' << n << ' ';
  std::set<int> s{5, 1, 5, 3};
  std::cout << '\n' << s.size() << ' ' << *s.begin() << '\n';
}`,
      { output: 'apple=1 fig=2 pear=3\n3 1' },
    ),
    explain(
      '[] inserts; find and contains do not',
      "`m[key]` returns a reference to the value and, if the key is missing, first inserts it with a default value (0 for numbers, empty for strings). So a lookup through `[]` can grow the map and does not work on a `const` map. To ask without changing anything use `find(key)` (an iterator, or `end()` when absent), `count(key)` or, since C++20, `contains(key)`. `at(key)` checks the key and stops the program here when it is missing.",
      cpp`
#include <iostream>
#include <map>
int main() {
  std::map<int, int> m{{1, 10}};
  int a = m[2];
  std::cout << a << ' ' << m.size() << ' ';
  std::cout << m.contains(3) << ' ' << m.size() << ' ';
  auto it = m.find(1);
  if (it != m.end()) std::cout << it->second;
  std::cout << '\n';
}`,
      { output: '0 2 0 2 10' },
    ),
    explain(
      'insert, insert_or_assign and try_emplace',
      "`insert({k, v})` does nothing when the key exists and returns a pair: an iterator and a `bool` that says whether it inserted. `insert_or_assign(k, v)` (C++17) overwrites an existing value. `try_emplace(k, args...)` (C++17) builds the value only when the key is absent, so the arguments are left untouched otherwise. `erase(key)` returns how many entries it removed; `erase(it)` removes one entry and returns the next iterator.",
      cpp`
#include <iostream>
#include <map>
#include <string>
int main() {
  std::map<std::string, int> m;
  auto [it1, ok1] = m.insert({"a", 1});
  auto [it2, ok2] = m.insert({"a", 2});
  m.insert_or_assign("a", 3);
  m.try_emplace("b", 4);
  m.try_emplace("b", 5);
  std::cout << ok1 << ok2 << ' ' << m["a"] << m["b"] << ' ';
  std::cout << m.erase("zz") << m.erase("b") << '\n';
}`,
      { output: '10 34 01' },
    ),
    explain(
      'Unordered containers, and what a key must provide',
      "`std::unordered_map` and `std::unordered_set` are hash tables: lookup takes constant time on average, but the iteration order is unspecified, so never print or test it directly (sort first, or use `map`). A `map` or `set` key needs `operator<` that is a strict weak ordering; an unordered key needs `==` and a `std::hash` specialisation. A transparent comparator, `std::map<std::string, int, std::less<>>`, lets `find` take a `string_view` without building a string.",
      cpp`
#include <iostream>
#include <set>
#include <unordered_set>
struct Pt {
  int x, y;
  bool operator<(const Pt& o) const { return x != o.x ? x < o.x : y < o.y; }
  bool operator==(const Pt& o) const { return x == o.x && y == o.y; }
};
template <> struct std::hash<Pt> {
  size_t operator()(const Pt& p) const { return p.x * 31u + p.y; }
};
int main() {
  std::set<Pt> ordered{{2, 1}, {1, 9}, {1, 2}};
  std::unordered_set<Pt> seen{{2, 1}, {2, 1}, {0, 0}};
  for (const Pt& p : ordered) std::cout << p.x << ',' << p.y << ' ';
  std::cout << seen.size() << '\n';
}`,
      { output: '1,2 1,9 2,1 2' },
    ),
    explain(
      'Adapters, and picking a container',
      "Start with `vector`: contiguous, fast to scan, fast at the back. `deque` adds fast push and pop at both ends; `list` splices in constant time but is slow to walk; `array` has a fixed size. `stack`, `queue` and `priority_queue` are adapters: they wrap another container and expose only push and pop at the right end. `priority_queue` always yields the largest element first. Pick by the operations you need, then measure.",
      cpp`
#include <iostream>
#include <queue>
#include <stack>
int main() {
  std::stack<int> st;
  std::queue<int> q;
  std::priority_queue<int> pq;
  for (int x : {3, 9, 4}) {
    st.push(x);
    q.push(x);
    pq.push(x);
  }
  std::cout << st.top() << ' ' << q.front() << ' ' << pq.top() << '\n';
  pq.pop();
  std::cout << pq.top() << ' ' << q.size() << '\n';
}`,
      { output: '4 3 9\n4 3' },
    ),
    explain(
      'Invalidation, and what is inside',
      "`map` and `set` are balanced trees with one heap node per element; `unordered_*` is an array of buckets pointing at nodes. Hence inserting into a tree invalidates nothing, erasing invalidates only the erased element, and a rehash of an unordered container invalidates its iterators but not references to elements. A `vector` that grows invalidates everything. `list` and `forward_list` never move elements: `splice` and `insert` invalidate nothing, and `erase` only the erased element. To erase while looping, use `it = m.erase(it)`; C++20 `std::erase_if(m, pred)` does the loop for you.",
      cpp`
#include <iostream>
#include <map>
#include <unordered_map>
int main() {
  std::unordered_map<int, int> um{{1, 100}};
  int& ref = um[1];
  for (int i = 2; i < 500; ++i) um[i] = i;
  std::map<int, int> m{{1, 1}, {2, 2}, {3, 3}, {4, 4}};
  for (auto it = m.begin(); it != m.end();) {
    if (it->first % 2 == 0) it = m.erase(it);
    else ++it;
  }
  std::cout << ref << ' ' << m.size() << '\n';
}`,
      { output: '100 2' },
    ),
    watch('Watch the last program: `ref` points at an element of `um`, and 500 insertions rehash the table several times, yet `ref` still reads 100, because the elements live in nodes. The loop erases keys 2 and 4 and leaves two entries, so the output is the line 100 2.'),
    gotcha("`if (m[key])` to test for presence silently adds the key. Use `contains`, `find` or `count`. Never rely on the order of an `unordered_map`; two libraries (or two runs of a program with randomised hashing) may order it differently. In older code you will see `m.find(k) != m.end()` for `contains`, and hand-written erase loops where `erase_if` fits, and `std::map<K, V>::iterator` spelled out."),
    recap(
      '`map` and `set` iterate in key order; `unordered_*` order is unspecified, so sort before printing.',
      '`m[key]` inserts a default value; `find`, `count` and `contains` (C++20) do not.',
      '`insert` keeps the old value, `insert_or_assign` overwrites, `try_emplace` builds the value only if the key is new.',
      'Trees keep references and iterators to other elements valid; a vector reallocation invalidates all; a rehash invalidates unordered iterators but not references.',
    ),
  ],

  // ---------------------------------------------------------------- iterators
  'cpp-iterators': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <iterator>
#include <vector>
int main() {
  std::vector<int> v{10, 20, 30, 40};
  auto it = v.begin();
  it += 2;
  --it;
  std::cout << *it << ' ' << *std::next(it) << ' ' << std::distance(v.begin(), it) << '\n';
}`,
      ['20 30 1', '30 40 2', '20 20 1'],
      0,
      '20 30 1',
      'The iterator moves to index 2, back to index 1 (value 20); `std::next` gives the following element (30) without moving `it`; the distance from the start is 1.',
    ),
    explain(
      'An iterator is a position in a container',
      "An iterator points at one element and is used like a pointer: `*it` reads it, `it->member` reaches a field, `++it` moves on. `c.begin()` is the first element and `c.end()` is one past the last, a position you may compare with but never dereference. An empty container has `begin() == end()`. `std::next(it, n)` returns a moved copy, and `std::distance(a, b)` counts the steps between two iterators.",
      cpp`
#include <iostream>
#include <string>
#include <vector>
int main() {
  std::vector<std::string> v{"a", "bb", "ccc"};
  for (std::vector<std::string>::const_iterator it = v.begin(); it != v.end(); ++it)
    std::cout << it->size() << ' ';
  std::vector<int> none;
  std::cout << (none.begin() == none.end()) << '\n';
}`,
      { output: '1 2 3 1' },
    ),
    explain(
      'Range-for is an iterator loop',
      "`for (decl : c) body` is shorthand for a loop that calls `c.begin()` and `c.end()`, then for each position initialises `decl` from `*it`. So `auto x` makes a copy of each element, `auto& x` an alias that can change it, and `const auto& x` a read-only alias without a copy. It works on arrays and on any type that has `begin()` and `end()`. Do not add or remove elements of the container inside the loop: that invalidates the hidden iterators.",
      cpp`
#include <iostream>
#include <string>
#include <vector>
int main() {
  std::vector<std::string> v{"x", "y"};
  for (auto s : v) s += "1";
  for (auto& s : v) s += "2";
  for (const auto& s : v) std::cout << s << ' ';
  int a[] = {1, 2, 3};
  for (int n : a) std::cout << n;
  std::cout << '\n';
}`,
      { output: 'x2 y2 123' },
    ),
    explain(
      'const, reverse and inserting iterators',
      "`cbegin()` and `cend()` give `const_iterator`s that read but cannot write; a `const` container gives them from `begin()` too. `rbegin()` and `rend()` walk backwards. `std::back_inserter(c)` is an output iterator that calls `c.push_back` on each assignment, so an algorithm can grow a container instead of overwriting. `std::copy(first, last, out)` copies a range to `out`; the next lessons cover more algorithms.",
      cpp`
#include <algorithm>
#include <iostream>
#include <iterator>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3};
  std::vector<int> w;
  std::copy(v.rbegin(), v.rend(), std::back_inserter(w));
  for (auto it = w.cbegin(); it != w.cend(); ++it) std::cout << *it;
  std::cout << ' ' << w.size() << '\n';
}`,
      { output: '321 3' },
    ),
    explainErr(
      'Iterator categories',
      "Iterators come in categories by what they can do. Input and forward iterators move forward; bidirectional ones (`list`, `map`, `set`) also go back with `--`; random-access ones (`vector`, `deque`) jump with `it + n` and subtract; contiguous ones (`vector`, `array`, `string`; C++20) also guarantee adjacent elements. An algorithm names the category it needs. Line 5 does not compile for a `list`: `it + 2` needs random access, and `std::sort` jumps around the same way. Use `list.sort()`, or `std::next(it, 2)`, which works everywhere (slowly on a list).",
      cpp`
#include <list>
int main() {
  std::list<int> l{3, 1, 2};
  auto it = l.begin();
  auto jump = it + 2;
}`,
      5,
      'invalid operands',
    ),
    explain(
      'A minimal iterator for your own type',
      "Range-for only needs `begin()` and `end()` that return something with `*`, `++` and `==`. Below, `Evens` counts in steps of two; C++20 derives `!=` from `==`. The loop stops when the position equals `end()` exactly, so the step must land on it: with an end of 7 this loop would never stop. Standard algorithms also need five type aliases (`value_type`, `difference_type`, `pointer`, `reference`, `iterator_category`) that this sketch leaves out.",
      cpp`
#include <iostream>
struct Evens {
  struct It {
    int i;
    int operator*() const { return i; }
    It& operator++() { i += 2; return *this; }
    bool operator==(const It&) const = default;
  };
  int hi;
  It begin() const { return {0}; }
  It end() const { return {hi}; }
};
int main() {
  for (int e : Evens{6}) std::cout << e << ' ';
  std::cout << '\n';
}`,
      { output: '0 2 4' },
    ),
    watch('Watch the first program: `it += 2` lands on 30, `--it` steps back to 20, and `std::next(it)` reads 30 without moving `it`; the distance from `begin()` is 1. It prints `20 30 1`.'),
    gotcha("`*v.end()` is undefined behaviour: `end()` is a boundary, not an element. A loop `while (it != v.end())` that skips past `end()` never stops. In older code you will see explicit-typed loops, `for (std::vector<int>::iterator it = v.begin(); ...)`, and `v.begin() + i` arithmetic. Range-for or an algorithm says the same thing with less to get wrong."),
    recap(
      '`begin()` is the first element and `end()` is one past the last; compare with `end()`, never dereference it.',
      'Range-for is an iterator loop: `auto` copies, `auto&` aliases, `const auto&` reads.',
      'Iterator categories (forward, bidirectional, random access, contiguous) decide which algorithms accept a container.',
      'A custom type works in range-for once it has `begin()` and `end()` returning something with `*`, `++` and `==`.',
    ),
  ],
};
