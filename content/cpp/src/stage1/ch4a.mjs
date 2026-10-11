// C++ Chapter 4, part 1: containers and iterators (WP-CPP-456). Predict-output keys are filled by the build (src/keys.json).
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-containers',
    lesson: {
      mentalModel: 'map and set keep unique keys sorted; unordered_* are hash tables with unspecified order, so sort before printing. m[key] inserts a default value, while find, count and contains do not. insert keeps the old value, insert_or_assign overwrites, try_emplace builds only for new keys. Trees never move elements; a rehash invalidates unordered iterators but not references; vector growth invalidates everything. Start with vector.',
      snippet: cpp`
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
      gotcha: 'Do not test for a key with `if (m[key])`: it inserts the key. Use contains, find or count, and never depend on the iteration order of an unordered container.',
    },
    questions: [
      po('a', 1, 'Letters are counted in a map. What does this program print?', cpp`
#include <iostream>
#include <map>
#include <string>
int main() {
  std::map<char, int> m;
  for (char c : std::string("banana")) m[c]++;
  for (const auto& [c, n] : m) std::cout << c << n << ' ';
  std::cout << '\n';
}`, ['A map visits its keys in ascending order.']),
      po('b', 2, 'Only reads are made, yet something changes. What does this program print?', cpp`
#include <iostream>
#include <map>
#include <string>
int main() {
  std::map<std::string, int> age{{"ann", 31}};
  int x = age["bob"];
  int y = age.count("cy");
  std::cout << x << y << age.size() << '\n';
}`, ['One of the two lookups adds an entry.']),
      mcq('c', 2, 'Which statement about `std::unordered_map` is true?', [
        'Iteration visits the keys in ascending order, like `map`',
        'Iteration order is unspecified, so a test should sort the keys before comparing',
        'Iteration visits the elements in the order they were inserted',
        'It needs `operator<` on the key type',
      ], 1, ['It is a hash table; think about what a hash table promises.'],
        reason('cppreference unordered_map: elements are organised into buckets by hash, no particular order is specified; keys need a hash and equality, not operator<. Insertion order is not kept.')),
      po('d', 3, 'Three ways to write to a map. What does this program print?', cpp`
#include <iostream>
#include <map>
#include <string>
int main() {
  std::map<int, std::string> m;
  m.insert({1, "one"});
  bool a = m.insert({1, "uno"}).second;
  m.insert_or_assign(1, "ein");
  auto r = m.try_emplace(2, "two");
  std::cout << a << r.second << ' ' << m[1] << ' ' << m[2] << '\n';
}`, ['`.second` of the insert result says whether a new element was added.']),
      sa('e', 3, 'Since C++20, which `std::map` member function returns a `bool` that says whether a key is present, without ever inserting? (Give just the function name.)', ['contains', 'contains()', '.contains()', 'map::contains', 'std::map::contains'], ['It was added because `count` returns a number and `find` returns an iterator.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <map>
int main() {
  std::map<int, int> m{{1, 1}};
  std::cout << m.contains(1) << m.contains(2) << m.size() << '\n';
}`, output: '101' }] }),
      mcq('f', 3, 'A program keeps `int& r = um[1];` for an `std::unordered_map<int, int> um`, then inserts a thousand more keys, which rehashes the table several times. Which statement is correct?', [
        '`r` stays valid, but iterators into `um` may have been invalidated',
        'Both `r` and every iterator into `um` stay valid',
        '`r` is dangling, but iterators into `um` stay valid',
        'Both `r` and the iterators are invalidated, because the table moved',
      ], 0, ['The elements live in separate nodes; the bucket array is what moves.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <unordered_map>
int main() {
  std::unordered_map<int, int> um{{1, 7}};
  int& r = um[1];
  for (int i = 2; i < 1000; ++i) um[i] = i;
  std::cout << r << '\n';
}`, output: '7' }], reasoning: 'cppreference unordered_map, Iterator invalidation: rehashing invalidates iterators and does not invalidate pointers or references to elements (the run above shows the reference intact).' }),
      fix('g', 4, 'The second `set` call should replace the price, so the program should print `7`. It prints `5`. Which line is wrong?', cpp`
#include <iostream>
#include <map>
#include <string>
int main() {
  std::map<std::string, int> price;
  price.insert({"tea", 5});
  price.insert({"tea", 7});
  std::cout << price["tea"] << '\n';
}`, [7], ['`insert` leaves an existing key untouched.'], { line: 7, text: '  price.insert_or_assign("tea", 7);' }, '7'),
      fix('h', 4, 'The program counts how many of three words are already known, and must leave the map unchanged, so it should print `12` (one hit, two entries). It prints `14`. Which line is wrong?', cpp`
#include <iostream>
#include <map>
#include <string>
int main() {
  std::map<std::string, int> seen{{"a", 2}, {"b", 1}};
  int hits = 0;
  for (std::string w : {"a", "c", "d"})
    if (seen[w] > 0) ++hits;
  std::cout << hits << seen.size() << '\n';
}`, [8], ['`seen[w]` adds the missing words, so the map is bigger afterwards.'], { line: 8, text: '    if (seen.contains(w)) ++hits;' }, '12'),
    ],
  },

  {
    concept: 'cpp-iterators',
    lesson: {
      mentalModel: 'An iterator is a position used like a pointer: *it, it->, ++it. begin() is the first element and end() is one past the last, so compare with it and never dereference it. Range-for is an iterator loop (auto copies, auto& aliases, const auto& reads). Categories (forward, bidirectional, random access, contiguous) decide which algorithms accept a container. Any type with begin() and end() works in range-for.',
      snippet: cpp`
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
      gotcha: 'end() is a boundary, not an element: dereferencing it is undefined behaviour. Do not modify a container inside a range-for over it.',
    },
    questions: [
      po('a', 1, 'Iterators are moved with helper functions. What does this program print?', cpp`
#include <iostream>
#include <iterator>
#include <vector>
int main() {
  std::vector<char> v{'x', 'y', 'z', 'w'};
  auto it = std::prev(v.end(), 2);
  std::cout << *it << std::distance(it, v.end()) << *std::next(v.begin()) << '\n';
}`, ['`prev(end, 2)` is two positions before the end.']),
      po('b', 2, 'Two loops edit a vector of strings, with different variable types. What does this program print?', cpp`
#include <iostream>
#include <string>
#include <vector>
int main() {
  std::vector<std::string> v{"a", "b"};
  for (auto s : v) s += "!";
  for (auto& s : v) s += "?";
  for (const auto& s : v) std::cout << s << ' ';
  std::cout << '\n';
}`, ['Only one loop variable is an alias.']),
      mcq('c', 2, 'Which statement about iterator categories is true?', [
        '`std::sort(l.begin(), l.end())` works for a `std::list` because every iterator can move',
        'Output iterators such as `back_inserter` can be moved backwards with `--`',
        'A `std::vector` has only forward iterators, because it stores elements in a row',
        '`std::sort` needs random-access iterators, so it cannot sort a `std::list` directly',
      ], 3, ['Sorting jumps to arbitrary positions.'],
        { checks: [{ code: cpp`
#include <list>
int main() {
  std::list<int> l{3, 1, 2};
  auto it = l.begin();
  auto jump = it + 2;
}`, error: { line: 5, contains: 'invalid operands' } }, { code: cpp`
#include <algorithm>
#include <iostream>
#include <list>
int main() {
  std::list<int> l{3, 1, 2};
  l.sort();
  std::cout << l.front() << '\n';
}`, output: '1' }] }),
      po('d', 3, 'A custom range steps by three. What does this program print?', cpp`
#include <iostream>
struct Steps {
  struct It {
    int i;
    int operator*() const { return i * i; }
    It& operator++() { i += 3; return *this; }
    bool operator==(const It&) const = default;
  };
  int stop;
  It begin() const { return {1}; }
  It end() const { return {stop}; }
};
int main() {
  for (int v : Steps{10}) std::cout << v << ' ';
  std::cout << '\n';
}`, ['The loop stops when the position equals 10; list the positions first.']),
      sa('e', 3, 'Which standard function returns the number of steps between two iterators? (Give its name with the `std::` prefix.)', ['std::distance', 'distance', 'std::distance()', 'distance()'], ['It lives in `<iterator>`.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <iterator>
#include <list>
int main() {
  std::list<int> l{4, 5, 6, 7};
  std::cout << std::distance(l.begin(), l.end()) << '\n';
}`, output: '4' }] }),
      fix('f', 4, 'The loop should double every element, so the program should print `2 4 6`. It does not compile. Which line is wrong?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3};
  for (auto it = v.cbegin(); it != v.cend(); ++it) *it *= 2;
  for (int x : v) std::cout << x << ' ';
  std::cout << '\n';
}`, [5], ['A `const_iterator` can read but not write.'], { line: 5, text: '  for (auto it = v.begin(); it != v.end(); ++it) *it *= 2;' }, '2 4 6'),
    ],
  },
];
