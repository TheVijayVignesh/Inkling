// C++ Chapter 4, part 2: lambdas and callables, then the standard algorithms (WP-CPP-456). Predict-output keys are filled by the build.
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-callables',
    lesson: {
      mentalModel: 'A lambda is a function object whose operator() is the body. [x] copies when the lambda is created, [&x] refers to the live variable, mutable lets the copy change (the original stays), [name = expr] builds a member (so a unique_ptr can be moved in), [this] captures the object pointer and [=] does not copy members. std::function stores any copyable callable of one signature, with indirection. A reference capture that outlives its variable dangles.',
      snippet: cpp`
#include <iostream>
int main() {
  int n = 1;
  auto byVal = [n] { return n; };
  auto byRef = [&n] { return n; };
  n = 5;
  std::cout << byVal() << ' ' << byRef() << '\n';
}`,
      gotcha: 'Never return or store a lambda that captures a local by reference: the local is gone when the lambda runs. Capture by value for anything that leaves the scope.',
    },
    questions: [
      po('a', 1, 'Two lambdas read `base` after it changes. What does this program print?', cpp`
#include <iostream>
int main() {
  int base = 100;
  auto f = [base](int x) { return base + x; };
  auto g = [&](int x) { return base + x; };
  base = 0;
  std::cout << f(1) << ' ' << g(1) << '\n';
}`, ['One lambda copied `base` when it was created; the other looks at the variable.']),
      po('b', 2, 'A mutable lambda is copied in the middle of its life. What does this program print?', cpp`
#include <iostream>
int main() {
  int n = 0;
  auto a = [n]() mutable { return ++n; };
  a();
  auto b = a;
  std::cout << a() << b() << a() << '\n';
}`, ['The copy `b` starts from the state `a` has when the copy is made.']),
      mcq('c', 2, 'In `Timer::get`, the lambda `[=] { return ms; }` is returned and `ms` is a data member. What does it capture?', [
        'A copy of `ms`, taken when `get` is called',
        'A reference to `ms` only, not the whole object',
        'The `this` pointer, so it reads the live member and breaks if the `Timer` is destroyed first',
        'Nothing: it does not compile, because members cannot be captured',
      ], 2, ['`[=]` copies local variables; a member is reached through `this`.'],
        { checks: [{ allowWarnings: true, code: cpp`
#include <functional>
#include <iostream>
struct Timer {
  int ms = 5;
  std::function<int()> get() { return [=] { return ms; }; }
};
int main() {
  Timer t;
  auto f = t.get();
  t.ms = 9;
  std::cout << f() << '\n';
}`, output: '9' }], reasoning: 'cppreference lambda: [=] captures odr-used local variables by copy and `this` implicitly (deprecated in C++20); the run shows the lambda sees the later change, so it did not copy ms. C++ Core Guidelines F.54 advises against default captures in member functions.' }),
      po('d', 3, 'Callables of three kinds are stored in one vector. What does this program print?', cpp`
#include <functional>
#include <iostream>
#include <vector>
struct Twice {
  int operator()(int x) const { return 2 * x; }
};
int main() {
  int k = 3;
  std::vector<std::function<int(int)>> ops;
  ops.push_back([](int x) { return x + 1; });
  ops.push_back(Twice{});
  ops.push_back([k](int x) { return x * k; });
  int v = 1;
  for (const auto& f : ops) v = f(v);
  std::cout << v << '\n';
}`, ['Apply the three callables in order, feeding each result to the next.']),
      sa('e', 3, 'What is the name of the technique `std::function` uses to hold lambdas, functors and function pointers behind one type? (two words)', ['type erasure', 'type-erasure', 'type erased', 'type-erased'], ['A base class with a virtual call hides the concrete type.'],
        reason('The lesson and cppreference std::function: it implements type erasure, wrapping any callable with a matching signature; Core Guidelines and the Tour describe the same technique.')),
      fix('f', 4, 'The lambda should add to `total`, so the program should print `3`. It prints `0`. Which line is wrong?', cpp`
#include <iostream>
int main() {
  int total = 0;
  auto add = [total](int x) mutable { total += x; };
  add(1);
  add(2);
  std::cout << total << '\n';
}`, [4], ['A copy changes inside the lambda only.'], { line: 4, text: '  auto add = [&total](int x) { total += x; };' }, '3'),
      fix('g', 4, 'The lambda should own the pointer and the program should print `5`. It does not compile. Which line is wrong?', cpp`
#include <iostream>
#include <memory>
#include <utility>
int main() {
  auto p = std::make_unique<int>(5);
  auto get = [p] { return *p; };
  std::cout << get() << '\n';
}`, [6], ['A `unique_ptr` cannot be copied into the closure; it must be moved.'], { line: 6, text: '  auto get = [q = std::move(p)] { return *q; };' }, '5'),
    ],
  },

  {
    concept: 'cpp-algorithms',
    lesson: {
      mentalModel: 'Algorithms work on iterator ranges. sort needs a strict weak ordering (false for equal elements, so never <=); stable_sort keeps equal elements in order. find, find_if and lower_bound return iterators to compare with end(); lower_bound needs sorted data. remove_if only moves, so erase afterwards (or erase_if in C++20); unique needs sorted input. accumulate takes its sum type from the start value. Chrono and random are typed and engine-based.',
      snippet: cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{3, 1, 2};
  std::sort(v.begin(), v.end(), [](int a, int b) { return a > b; });
  for (int x : v) std::cout << x << ' ';
  std::cout << '\n';
}`,
      gotcha: 'remove_if does not shrink the vector: erase the tail it returns. A comparator that is true for equal elements is undefined behaviour. accumulate with 0 over doubles truncates; use 0.0.',
    },
    questions: [
      po('a', 1, 'Two searches over strings. What does this program print?', cpp`
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
int main() {
  std::vector<std::string> w{"kiwi", "fig", "plum", "pear"};
  std::cout << std::count_if(w.begin(), w.end(), [](const std::string& s) { return s.size() == 4; }) << ' ';
  auto it = std::find(w.begin(), w.end(), "fig");
  std::cout << (it - w.begin()) << '\n';
}`, ['Three words have four letters; the index counts from zero.']),
      po('b', 2, '`remove` is called without `erase`. What does this program print?', cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{5, 1, 5, 2, 5};
  auto last = std::remove(v.begin(), v.end(), 5);
  std::cout << v.size() << ' ' << (last - v.begin()) << ' ';
  for (auto it = v.begin(); it != last; ++it) std::cout << *it;
  std::cout << '\n';
}`, ['`remove` moves the kept elements forward and returns where they end; it does not resize.']),
      mcq('c', 2, 'Which comparator is NOT a valid strict weak ordering for `std::sort` on integers?', [
        '`[](int a, int b) { return a < b; }`',
        '`[](int a, int b) { return a > b; }`',
        '`[](int a, int b) { return a <= b; }`',
        '`[](int a, int b) { return a % 10 < b % 10; }`',
      ], 2, ['Ask what each returns when `a` and `b` are equal.'],
        reason('cppreference Compare and std::sort: comp(a, a) must be false (irreflexive); `<=` is true for equal elements, so the behaviour is undefined. The other three are strict weak orderings (the modulo one treats numbers with the same last digit as equivalent).')),
      po('d', 3, 'Words are sorted by length with a generic lambda. What does this program print?', cpp`
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
int main() {
  std::vector<std::string> w{"kiwi", "fig", "plum", "pear", "apple"};
  std::stable_sort(w.begin(), w.end(), [](const auto& a, const auto& b) { return a.size() < b.size(); });
  for (const auto& s : w) std::cout << s << ' ';
  std::cout << '\n';
}`, ['Equal lengths keep their original order.']),
      sa('e', 3, 'Which algorithm, for a sorted range, returns an iterator to the first element that is not less than a given value? (Give its name.)', ['lower_bound', 'std::lower_bound', 'lower_bound()', 'std::lower_bound()'], ['It does a binary search.'],
        { checks: [{ code: cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{1, 3, 5, 7};
  std::cout << *std::lower_bound(v.begin(), v.end(), 4) << '\n';
}`, output: '5' }] }),
      fix('f', 4, 'The negatives should be removed, so the program should print `3`. It prints `5`. Which line is wrong?', cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{4, -1, 7, -2, 9};
  std::remove_if(v.begin(), v.end(), [](int x) { return x < 0; });
  std::cout << v.size() << '\n';
}`, [6], ['`remove_if` leaves the size alone.'], { line: 6, text: '  v.erase(std::remove_if(v.begin(), v.end(), [](int x) { return x < 0; }), v.end());' }, '3'),
      fix('g', 4, 'The prices add up to 7, so the program should print `7`. It prints `6`. Which line is wrong?', cpp`
#include <iostream>
#include <numeric>
#include <vector>
int main() {
  std::vector<double> prices{1.5, 2.5, 3.0};
  double total = std::accumulate(prices.begin(), prices.end(), 0);
  std::cout << total << '\n';
}`, [6], ['The start value `0` is an `int`, and so is the running total.'], { line: 6, text: '  double total = std::accumulate(prices.begin(), prices.end(), 0.0);' }, '7'),
      po('h', 4, '`<numeric>` fills and combines, and `<chrono>` converts durations. What does this program print?', cpp`
#include <chrono>
#include <iostream>
#include <numeric>
#include <vector>
int main() {
  using namespace std::chrono_literals;
  std::vector<int> v(5);
  std::iota(v.begin(), v.end(), 3);
  auto t = 2500ms;
  std::cout << v[4] << ' ' << std::lcm(4, 6) << ' ';
  std::cout << std::chrono::duration_cast<std::chrono::seconds>(t).count() << ' ';
  std::cout << std::accumulate(v.begin(), v.end(), 0) << '\n';
}`, ['`iota` writes 3, 4, 5, 6, 7, and `duration_cast` to seconds truncates.']),
    ],
  },
];
