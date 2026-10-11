// C++ Chapter 4, part 2: lambdas and callables, then the standard algorithms (WP-CPP-456).
import { cpp, guess, explain, watch, gotcha, recap, cppref, cpg } from '../helpers.mjs';

export const sources = {
  'cpp-callables': [
    cppref('cpp/language/lambda', 'Lambda expressions'),
    cppref('cpp/utility/functional/function', 'std::function'),
    cppref('cpp/utility/functional/invoke', 'std::invoke'),
    cpg('f53-avoid-capturing-by-reference-in-lambdas-that-will-be-used-non-locally-including-returned-stored-on-the-heap-or-passed-to-another-thread', 'F.53: avoid capturing by reference in lambdas that outlive the scope'),
  ],
  'cpp-algorithms': [
    cppref('cpp/algorithm', 'Algorithms library'),
    cppref('cpp/algorithm/remove', 'std::remove, std::remove_if (erase-remove)'),
    cppref('cpp/algorithm/stable_sort', 'std::stable_sort'),
    cppref('cpp/named_req/Compare', 'Compare (strict weak ordering)'),
  ],
};

export default {
  // ---------------------------------------------------------------- callables
  'cpp-callables': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
int main() {
  int n = 1;
  auto byVal = [n] { return n; };
  auto byRef = [&n] { return n; };
  n = 5;
  std::cout << byVal() << ' ' << byRef() << '\n';
}`,
      ['1 5', '5 5', '1 1'],
      0,
      '1 5',
      'A by-value capture copies `n` when the lambda is created, so it keeps 1. A by-reference capture reads the live `n`, which is 5 by the time it is called.',
    ),
    explain(
      'A lambda is a function object you write inline',
      "`[captures](parameters) -> return_type { body }` creates an object of a new, unnamed class whose `operator()` is the body; the object is called a closure. The return type is deduced, so `-> T` is optional. A hand-written class with `operator()` (a functor) does the same job. Coming from C: this replaces the function pointer plus `void*` of `qsort`, with the captured state stored in the object.",
      cpp`
#include <iostream>
struct Twice {
  int operator()(int x) const { return 2 * x; }
};
int main() {
  auto add = [](int a, int b) { return a + b; };
  auto half = [](double x) -> double { return x / 2; };
  Twice twice;
  std::cout << add(2, 3) << ' ' << half(5) << ' ' << twice(4) << ' ';
  std::cout << [](int x) { return x * x; }(7) << '\n';
}`,
      { output: '5 2.5 8 49' },
    ),
    explain(
      'Captures: copy, reference and mutable',
      "The brackets say which outer variables the body may use. `[x]` copies `x`, `[&x]` refers to it, `[=]` copies every variable the body uses, `[&]` refers to all of them. A copy is made when the lambda is created, not when it is called. Copies are read-only unless you write `mutable`, and a changed copy stays inside the lambda: the original is untouched. Copying a closure copies its captured state, so the copy starts from the values at that moment.",
      cpp`
#include <iostream>
int main() {
  int n = 10;
  auto c = [n]() mutable { return ++n; };
  auto d = c;
  std::cout << c() << c() << ' ' << d() << ' ' << n << '\n';
}`,
      { output: '1112 11 10' },
    ),
    explain(
      'Init-captures, move-only values and this',
      "`[name = expr]` (an init-capture, C++14) creates a new member of the closure from any expression, so a lambda can own a moved `unique_ptr`; such a closure is move-only. Inside a member function `[this]` captures the pointer to the current object and members are used through it. `[=]` does not copy members, and it is `[*this]` (C++17) that copies the whole object. Keep `[=]` and `[&]` for short local lambdas.",
      cpp`
#include <iostream>
#include <memory>
#include <utility>
struct Counter {
  int n = 0;
  auto bump() { return [this] { return ++n; }; }
};
int main() {
  auto p = std::make_unique<int>(7);
  auto owns = [q = std::move(p)] { return *q; };
  Counter c;
  auto f = c.bump();
  f();
  std::cout << owns() << ' ' << (p == nullptr) << ' ' << f() << ' ' << c.n << '\n';
}`,
      { output: '7 1 2 2' },
    ),
    explain(
      'Generic lambdas, std::function and what to choose',
      "A parameter written `auto` makes a generic lambda: one body, any type. `std::function<R(Args...)>` (in `<functional>`) holds any copyable callable with that signature: a function pointer, functor or lambda. It can be empty and may allocate, and each call is indirect, which is the price of one type for many callables. Choose a template parameter or `auto` for speed, a function pointer for C APIs, and `std::function` to store callables of unknown type.",
      cpp`
#include <functional>
#include <iostream>
int twice(int x) { return 2 * x; }
int main() {
  std::function<int(int)> f;
  std::cout << bool(f) << ' ';
  f = [](int x) { return x + 1; };
  std::cout << f(1) << ' ';
  f = twice;
  auto show = [](auto v) { std::cout << v << ' '; };
  show(f(4));
  show(2.5);
  std::cout << '\n';
}`,
      { output: '0 2 8 2.5' },
    ),
    explain(
      'Dangling captures',
      "A lambda that captures a local by reference holds a reference, not a copy. If the lambda outlives that local (it is returned, stored in a member or a `std::function`, or run later) the reference dangles, and calling it is undefined behaviour. Capture by value for any lambda that leaves the scope. `[this]` dangles the same way when the object is destroyed first. The commented line below is the bug; the working version copies `k`.",
      cpp`
#include <functional>
#include <iostream>
std::function<int(int)> make_adder(int k) {
  // return [&k](int x) { return x + k; };   // BUG: k dies when make_adder returns
  return [k](int x) { return x + k; };
}
int main() {
  auto add5 = make_adder(5);
  std::cout << add5(1) << ' ' << make_adder(10)(1) << '\n';
}`,
      { output: '6 11' },
    ),
    explain(
      'std::invoke, and type erasure underneath',
      "`std::invoke(f, args...)` calls anything callable, including a pointer to a member function (`std::invoke(&T::get, obj)`), which plain call syntax cannot. `std::function` hides the concrete type with type erasure: a small base class with a virtual `call`, and a template derived class that stores the real callable. The sketch builds one by hand; Chapter 5 explains the `template` syntax.",
      cpp`
#include <functional>
#include <iostream>
#include <memory>
#include <string>
struct AnyFn {
  struct Base {
    virtual ~Base() = default;
    virtual int call(int) const = 0;
  };
  template <class F> struct Model : Base {
    F f;
    Model(F g) : f(g) {}
    int call(int x) const override { return f(x); }
  };
  std::unique_ptr<Base> p;
  template <class F> AnyFn(F f) : p(new Model<F>(f)) {}
  int operator()(int x) const { return p->call(x); }
};
int main() { std::cout << AnyFn([](int x) { return x * 3; })(4) << ' ' << std::invoke(&std::string::size, std::string("abc")) << '\n'; }`,
      { output: '12 3' },
    ),
    watch('Watch the first program: `byVal` was built when `n` was 1 and keeps that copy; `byRef` looks at the real `n`, which has become 5 by the call. It prints `1 5`.'),
    gotcha("A reference capture is only safe while the variable lives. `[&]` in a lambda you return, store or hand to another thread is a dangling-reference bug waiting for a later call. Coming from Python or Java: a closure there keeps variables alive; in C++ it does not unless you capture by value. In older code you will see `std::bind`, `bind1st` and hand-written functor classes; a lambda replaces them."),
    recap(
      'A lambda is an object whose `operator()` is the body; `[x]` copies when created, `[&x]` refers, `mutable` lets the copy change.',
      '`[name = expr]` moves or computes a captured member; `[this]` captures a pointer to the object, `[=]` does not copy members.',
      '`std::function` stores any copyable callable of one signature, at the cost of indirection and maybe allocation.',
      'A reference capture that outlives its variable dangles: capture by value for lambdas that leave the scope.',
    ),
  ],

  // ---------------------------------------------------------------- algorithms
  'cpp-algorithms': [
    guess(
      'What does this program print?',
      cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{3, 1, 2};
  std::sort(v.begin(), v.end(), [](int a, int b) { return a > b; });
  for (int x : v) std::cout << x << ' ';
  std::cout << '\n';
}`,
      ['1 2 3', '3 2 1', '3 1 2'],
      1,
      '3 2 1',
      'The comparator says `a` goes before `b` when `a` is larger, so the vector ends up in descending order.',
    ),
    explain(
      'sort, stable_sort and the comparator rule',
      "`std::sort(first, last, comp)` needs random-access iterators; `comp(a, b)` must return true only when `a` goes strictly before `b`. That is a strict weak ordering: `comp(a, a)` must be false, so `<=` is a bug and undefined behaviour. `sort` may reorder equal elements; `stable_sort` keeps their original order. Coming from C: `qsort` with a `void*` comparator becomes `sort` with a typed lambda.",
      cpp`
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
struct P {
  std::string name;
  int age;
};
int main() {
  std::vector<P> v{{"ann", 30}, {"bob", 25}, {"cy", 30}, {"di", 25}};
  std::stable_sort(v.begin(), v.end(), [](const P& a, const P& b) { return a.age < b.age; });
  for (const P& p : v) std::cout << p.name << ' ';
  std::cout << '\n';
}`,
      { output: 'bob di ann cy' },
    ),
    explain(
      'Searching and counting',
      "`find(first, last, value)` and `find_if(first, last, pred)` return an iterator to the first match, or `last` when there is none: compare with `end()` before dereferencing. `count_if` counts matches; `any_of`, `all_of` and `none_of` answer yes or no. `lower_bound(first, last, value)` does a binary search and works only on sorted data: it returns the first element that is not less than `value`.",
      cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{2, 4, 7, 9, 12};
  auto odd = [](int x) { return x % 2 == 1; };
  auto it = std::find_if(v.begin(), v.end(), odd);
  std::cout << *it << ' ' << std::count_if(v.begin(), v.end(), [](int x) { return x > 3; }) << ' ';
  std::cout << std::any_of(v.begin(), v.end(), [](int x) { return x > 10; }) << ' ';
  std::cout << std::lower_bound(v.begin(), v.end(), 9) - v.begin() << '\n';
}`,
      { output: '7 4 1 3' },
    ),
    explain(
      'transform and accumulate',
      "`std::transform(first, last, out, f)` writes `f(x)` for every element to `out`; pair it with `std::back_inserter` so the destination grows. `std::accumulate(first, last, init)` (in `<numeric>`) adds up, and the type of `init` is the type of the running total: with an `int` start, a `double` sum is truncated at every step. Write `0.0` for doubles and `std::string()` to join strings.",
      cpp`
#include <algorithm>
#include <iostream>
#include <iterator>
#include <numeric>
#include <vector>
int main() {
  std::vector<double> v{0.5, 1.5, 2.5};
  std::vector<int> sq;
  std::transform(v.begin(), v.end(), std::back_inserter(sq), [](double d) { return int(d * 2); });
  double a = std::accumulate(v.begin(), v.end(), 0.0);
  int b = std::accumulate(v.begin(), v.end(), 0);
  std::cout << a << ' ' << b << ' ' << sq[0] << sq[1] << sq[2] << '\n';
}`,
      { output: '4.5 3 135' },
    ),
    explain(
      'Erase-remove, erase_if and unique',
      "`remove_if` cannot shrink a container, because it only sees iterators. It shifts the elements to keep to the front and returns the new end; the tail holds unspecified leftovers. Follow it with `v.erase(newEnd, v.end())`: the erase-remove idiom. C++20 `std::erase_if(v, pred)` does both. `unique` drops adjacent duplicates, so call it after `sort` and erase the tail the same way.",
      cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3, 4, 5, 6}, w = v, d{4, 1, 4, 2, 1};
  v.erase(std::remove_if(v.begin(), v.end(), [](int x) { return x % 2 == 0; }), v.end());
  std::erase_if(w, [](int x) { return x > 4; });
  std::sort(d.begin(), d.end());
  d.erase(std::unique(d.begin(), d.end()), d.end());
  for (int x : v) std::cout << x;
  std::cout << ' ' << w.size() << ' ';
  for (int x : d) std::cout << x;
  std::cout << '\n';
}`,
      { output: '135 4 124' },
    ),
    explain(
      'Numbers, time and randomness',
      "`<numeric>` has `iota` (fill with 10, 11, 12...), `gcd` and `lcm` (greatest common divisor, least common multiple). `<chrono>` has typed durations: `1500ms` is a `milliseconds` value, `duration_cast<seconds>` converts (truncating), `.count()` reads the number; use `steady_clock` to time things and `system_clock` for wall time. `<random>` separates an engine (`std::mt19937`, deterministic from its seed) from a distribution; the distribution's output differs between libraries, so avoid `rand()` and never test exact random numbers.",
      cpp`
#include <chrono>
#include <iostream>
#include <numeric>
#include <vector>
int main() {
  using namespace std::chrono_literals;
  std::vector<int> v(5);
  std::iota(v.begin(), v.end(), 10);
  auto t = 1500ms;
  std::cout << v[4] << ' ' << std::gcd(12, 18) << ' ';
  std::cout << std::chrono::duration_cast<std::chrono::seconds>(t).count() << ' ' << (t + 2s).count() << '\n';
}`,
      { output: '14 6 1 3500' },
    ),
    watch('Watch the sort: the lambda `a > b` puts bigger numbers first, so `{3, 1, 2}` becomes `3 2 1`. The same call with `a < b`, or with no comparator, gives ascending order. It prints `3 2 1`.'),
    gotcha("A comparator must be false for equal elements: `a <= b` breaks the ordering rules and is undefined behaviour, even if it appears to work. `remove_if` alone leaves the size unchanged; erase afterwards. `accumulate` with `0` over doubles silently truncates. In older code you will see hand-written index loops and functor classes passed to `std::sort`; a lambda reads better."),
    recap(
      '`sort` needs a strict weak ordering (false for equal elements); `stable_sort` keeps the order of equal ones.',
      '`find`, `find_if` and `lower_bound` return an iterator; compare with `end()` first; `lower_bound` needs sorted input.',
      'Erase-remove (or C++20 `erase_if`) shrinks a container; `unique` works on sorted data; the `accumulate` start value sets the sum type.',
      '`<chrono>` gives typed durations and `<random>` splits engine from distribution; do not print random numbers in tests.',
    ),
  ],
};
