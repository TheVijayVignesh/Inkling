// C++ Chapter 5, part 2: variadic templates and traits, concepts, constexpr (WP-CPP-456). Predict-output keys are filled by the build.
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-meta',
    lesson: {
      mentalModel: 'A parameter pack (class... Ts, Ts... xs) takes any number of arguments; xs... expands it and sizeof...(xs) counts it. Folds like (xs + ...) and (0 + ... + xs) replace recursion. Type traits (is_integral_v, remove_cvref_t, conditional_t) answer questions about types, and if constexpr discards the false branch so it need not be valid for that T. SFINAE silently drops an overload whose signature fails to substitute: read enable_if in old code, write if constexpr or concepts.',
      snippet: cpp`
#include <iostream>
template <class... Ts> int count(Ts... xs) { return sizeof...(xs); }
template <class... Ts> auto sum(Ts... xs) { return (xs + ...); }
int main() {
  std::cout << count(1, 'a', 2.5) << ' ' << sum(1, 2, 3, 4) << '\n';
}`,
      gotcha: 'A fold over an empty pack is an error for most operators unless you give a start value, (0 + ... + xs). if constexpr only discards a branch when its condition depends on a template parameter.',
    },
    questions: [
      po('a', 1, 'A fold with a start value, and the pack size. What does this program print?', cpp`
#include <iostream>
template <class... Ts> int product(Ts... xs) { return (1 * ... * xs); }
template <class... Ts> int n(Ts...) { return sizeof...(Ts); }
int main() {
  std::cout << product(2, 3, 4) << n() << n(1, 2) << '\n';
}`, ['The three numbers are 24, 0 and 2, printed with no spaces.']),
      po('b', 2, 'One template, different branches. What does this program print?', cpp`
#include <iostream>
template <class T> int weight(T) {
  if constexpr (sizeof(T) > 4) return 2;
  else return 1;
}
int main() {
  std::cout << weight('a') << weight(1) << weight(1LL) << weight(1.0) << '\n';
}`, ['`char` is 1 byte, `int` 4, `long long` and `double` 8.']),
      mcq('c', 2, 'Does this program compile?\n```cpp\n#include <type_traits>\ntemplate <class T> void f(T x) {\n  if constexpr (std::is_integral_v<T>) { x.bump(); }\n}\nint main() { f(2.5); }\n```', [
        'Yes: the branch is discarded for `double`, so `x.bump()` is never instantiated',
        'No: `double` has no member `bump`',
        'Yes, but only because there is no `else` branch',
        'No: `if constexpr` cannot contain a member call',
      ], 0, ['The condition is false for `double`; ask whether the discarded branch is checked.'],
        { checks: [{ allowWarnings: true, code: cpp`
#include <iostream>
#include <type_traits>
template <class T> void f(T x) {
  if constexpr (std::is_integral_v<T>) { x.bump(); }
}
int main() {
  f(2.5);
  std::cout << "ok\n";
}`, output: 'ok' }, { code: cpp`
#include <type_traits>
template <class T> void f(T x) {
  if (std::is_integral_v<T>) { x.bump(); }
}
int main() { f(2.5); }`, error: { line: 3, contains: 'member reference' } }] }),
      po('d', 3, 'A tuple is unpacked into a call. What does this program print?', cpp`
#include <iostream>
#include <tuple>
int main() {
  auto t = std::make_tuple(2, 3, 4);
  std::cout << std::apply([](int a, int b, int c) { return a * b + c; }, t) << ' ' << std::tuple_size_v<decltype(t)> << '\n';
}`, ['`apply` calls the lambda as `f(2, 3, 4)`.']),
      mcq('e', 3, 'A call `first(5)` meets the overload `template <class T> typename T::value_type first(T& c);` next to a fallback `int first(...)`. What happens to the template overload?', [
        'The program fails to compile with an error inside the template',
        'The template is chosen and the error appears at run time',
        'The compiler converts `int` into a type that has `value_type`',
        'It is silently dropped from the candidates, and the fallback is called',
      ], 3, ['`int::value_type` is not a valid type; the question is where that failure counts.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <vector>
template <class T> typename T::value_type first(T& c) { return c[0]; }
int first(...) { return -1; }
int main() {
  std::vector<int> v{7};
  int n = 5;
  std::cout << first(v) << ' ' << first(n) << '\n';
}`, output: '7 -1' }], reasoning: 'cppreference SFINAE (enable_if): when substituting explicitly specified or deduced arguments into the signature fails, the specialisation is discarded from the overload set instead of causing a compile error; the run shows the fallback chosen for an int.' }),
      sa('f', 3, 'Which C++17 statement discards the branch that is not taken at compile time, replacing many `enable_if` overloads? (two words)', ['if constexpr', 'constexpr if', 'if constexpr()', '`if constexpr`'], ['It is written `if` followed by a keyword.'],
        reason('The lesson and cppreference if statement: `if constexpr` (C++17) evaluates the condition at compile time and discards the false branch, which is not instantiated inside a template.')),
    ],
  },

  {
    concept: 'cpp-concepts',
    lesson: {
      mentalModel: 'A concept (C++20) is a named compile-time condition on template arguments; attach it as template <C T>, a requires clause, or C auto x. Prefer standard concepts (integral, invocable, ranges::range); a concept used by name is a bool constant. A requires expression lists operations a type must support. When two templates match, the more constrained one wins (subsumption). A failed constraint reads "no matching function" plus "because ... does not satisfy ...".',
      snippet: cpp`
#include <concepts>
#include <iostream>
void show(std::integral auto) { std::cout << "int "; }
void show(auto) { std::cout << "other "; }
int main() {
  show(3);
  show(2.5);
  show('a');
  std::cout << '\n';
}`,
      gotcha: 'Constraints are checked at the call, but they only check that the operations compile, not what they mean. Subsumption works only through named concepts joined with && or ||.',
    },
    questions: [
      po('a', 1, 'Three overloads are constrained differently. What does this program print?', cpp`
#include <concepts>
#include <iostream>
void tag(std::floating_point auto) { std::cout << 'F'; }
void tag(std::integral auto) { std::cout << 'I'; }
void tag(auto) { std::cout << '?'; }
int main() {
  tag(1);
  tag(1.5f);
  tag("s");
  tag(2L);
  std::cout << '\n';
}`, ['A string literal is neither integral nor floating point.']),
      po('b', 2, 'A concept is tested on four types. What does this program print?', cpp`
#include <iostream>
#include <string>
#include <utility>
#include <vector>
template <class T> concept HasSize = requires(const T& t) { t.size(); };
int main() {
  std::cout << HasSize<std::string> << HasSize<std::vector<int>> << HasSize<int[3]> << HasSize<std::pair<int, int>> << '\n';
}`, ['An array and a `pair` have no `size()` member.']),
      mcq('c', 2, 'Is the call `half(3)` accepted by the compiler, and what comes of it?\n```cpp\n#include <concepts>\ntemplate <std::floating_point T> T half(T x) { return x / 2; }\nint main() { return half(3); }\n```', [
        'It does not compile: `int` does not satisfy `std::floating_point`',
        'It compiles, and `half(3)` returns 1',
        'It compiles: `3` is converted to `double`',
        'It compiles with a warning about the integer',
      ], 0, ['`T` is deduced from the argument, then checked against the concept.'],
        { checks: [{ code: cpp`
#include <concepts>
template <std::floating_point T> T half(T x) { return x / 2; }
int main() { return half(3); }`, error: { line: 3, contains: 'no matching function' } }, { code: cpp`
#include <concepts>
#include <iostream>
template <std::floating_point T> T half(T x) { return x / 2; }
int main() { std::cout << half(3.0) << '\n'; }`, output: '1.5' }] }),
      mcq('d', 3, 'Which calls in `main` compile?\n```cpp\n#include <concepts>\nvoid f(std::integral auto, std::integral auto) {}\ntemplate <std::integral T> void g(T, T) {}\nint main() {\n  f(1, 2L);\n  g(1, 2L);\n}\n```', [
        'Both',
        'Only `f(1, 2L)`: each `auto` is deduced separately, but `g` needs one `T` for both',
        'Only `g(1, 2L)`',
        'Neither',
      ], 1, ['`f` has two independent placeholders; `g` has one `T`.'],
        { checks: [{ code: cpp`
#include <concepts>
void f(std::integral auto, std::integral auto) {}
int main() { f(1, 2L); }`, output: '' }, { code: cpp`
#include <concepts>
template <std::integral T> void g(T, T) {}
int main() { g(1, 2L); }`, error: { line: 3, contains: 'no matching function' } }] }),
      mcq('e', 3, 'Two overloads exist: `template <class T> const char* f(T)` returning `"plain"`, and `template <std::integral T> const char* f(T)` returning `"constrained"`. Which one does `f(5)` call?', [
        'The first, because it was declared first',
        'Neither: the call is ambiguous',
        'Whichever the linker finds first',
        'The second, because it is more constrained than the first',
      ], 3, ['Both accept an `int`; one has an extra requirement.'],
        { checks: [{ code: cpp`
#include <concepts>
#include <iostream>
template <class T> const char* f(T) { return "plain"; }
template <std::integral T> const char* f(T) { return "constrained"; }
int main() { std::cout << f(5) << ' ' << f(2.5) << '\n'; }`, output: 'constrained plain' }] }),
      sa('f', 3, 'What is the name of the rule by which the compiler prefers the more constrained of two viable templates? (one word)', ['subsumption', 'subsume', 'constraint subsumption'], ['`signed_integral` implies `integral`, so it ... the other.'],
        reason('The lesson and cppreference constraints: if the constraints of one declaration subsume the other\'s, it is more constrained and is preferred in overload resolution.')),
    ],
  },

  {
    concept: 'cpp-constexpr',
    lesson: {
      mentalModel: 'A constexpr variable is a compile-time constant; a constexpr function can run at compile time with constant arguments and still runs normally otherwise. Constant evaluation rejects undefined behaviour and I/O; C++20 allows loops and transient vector/string. consteval must run at compile time, constinit guarantees static initialisation without const, if consteval (C++23) tests the context. Compute tables with a constexpr function and check them with static_assert.',
      snippet: cpp`
#include <iostream>
constexpr int sq(int x) { return x * x; }
int main() {
  constexpr int a = sq(5);
  int n = 6;
  std::cout << a << ' ' << sq(n) << '\n';
}`,
      gotcha: 'constexpr does not force compile-time evaluation: a call with run-time arguments runs at run time. Use consteval or a constexpr variable when you need the guarantee.',
    },
    questions: [
      po('a', 1, 'A recursive `constexpr` function runs both ways. What does this program print?', cpp`
#include <iostream>
constexpr int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
int main() {
  constexpr int a = fact(4);
  int n = 5;
  std::cout << a << ' ' << fact(n) << '\n';
}`, ['One call is computed by the compiler and the other when the program runs; both give the same kind of answer.']),
      po('b', 2, 'The array size comes from a `constexpr` function. What does this program print?', cpp`
#include <array>
#include <iostream>
constexpr int twice(int x) { return 2 * x; }
int main() {
  std::array<int, twice(3) + 1> a{};
  std::cout << a.size() << sizeof(a) / sizeof(int) << '\n';
}`, ['`twice(3) + 1` is 7.']),
      mcq('c', 2, 'Will the compiler accept the `constexpr` variable `k` below?\n```cpp\nconstexpr int twice(int x) { return 2 * x; }\nint main() {\n  int n = 3;\n  constexpr int k = twice(n);\n  return k;\n}\n```', [
        'It compiles, and `k` is 6',
        'It does not compile: `twice` is not allowed to be `constexpr`',
        'It compiles, but `k` is computed at run time',
        'It does not compile: `n` is not a constant expression, so `k` cannot be `constexpr`',
      ], 3, ['A `constexpr` variable needs an initialiser the compiler can compute.'],
        { checks: [{ code: cpp`
constexpr int twice(int x) { return 2 * x; }
int main() {
  int n = 3;
  constexpr int k = twice(n);
  return k;
}`, error: { line: 4, contains: 'constant expression' } }, { code: cpp`
#include <iostream>
constexpr int twice(int x) { return 2 * x; }
int main() {
  constexpr int n = 3;
  constexpr int k = twice(n);
  std::cout << k << '\n';
}`, output: '6' }] }),
      po('d', 3, 'A table is filled at compile time. What does this program print?', cpp`
#include <array>
#include <iostream>
constexpr auto digits() {
  std::array<int, 4> a{};
  for (int i = 0; i < 4; ++i) a[i] = i * 10;
  return a;
}
constexpr auto d = digits();
static_assert(d[2] == 20);
int main() {
  std::cout << d[3] + d[1] << ' ' << d.size() << '\n';
}`, ['The elements are 0, 10, 20 and 30.']),
      mcq('e', 3, 'With `constexpr int a(int x)` and `consteval int b(int x)`, and `int n = 4;`, which call is an error?', [
        '`a(n)`',
        '`b(n)`',
        '`a(4)`',
        '`b(4)`',
      ], 1, ['A `consteval` function may only be called with constant arguments.'],
        { checks: [{ code: cpp`
consteval int b(int x) { return x + 1; }
int main() {
  int n = 4;
  return b(n);
}`, error: { line: 4, contains: 'consteval' } }, { code: cpp`
#include <iostream>
constexpr int a(int x) { return x + 1; }
consteval int b(int x) { return x + 1; }
int main() {
  int n = 4;
  std::cout << a(n) << a(4) << b(4) << '\n';
}`, output: '555' }] }),
      sa('f', 3, 'Which specifier guarantees that a global variable is initialised at compile time but, unlike `constexpr`, lets you change it later? (one word)', ['constinit', 'constinit specifier'], ['It is spelled like `const` plus `init`.'],
        { checks: [{ code: cpp`
#include <iostream>
constinit int g = 3;
int main() {
  g += 1;
  std::cout << g << '\n';
}`, output: '4' }] }),
    ],
  },
];
