// C++ Chapter 5, part 2: variadic templates and traits, concepts, constexpr (WP-CPP-456).
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg } from '../helpers.mjs';

export const sources = {
  'cpp-meta': [
    cppref('cpp/language/parameter_pack', 'Parameter packs'),
    cppref('cpp/language/fold', 'Fold expressions (C++17)'),
    cppref('cpp/language/if', 'if constexpr (C++17)'),
    cppref('cpp/types/enable_if', 'std::enable_if and SFINAE'),
  ],
  'cpp-concepts': [
    cppref('cpp/language/constraints', 'Constraints and concepts'),
    cppref('cpp/concepts', 'Concepts library'),
    cppref('cpp/language/requires', 'requires expression'),
    cpg('t11-whenever-possible-use-standard-concepts', 'T.11: whenever possible use standard concepts'),
  ],
  'cpp-constexpr': [
    cppref('cpp/language/constant_expression', 'Constant expressions (undefined behaviour, allocation)'),
    cppref('cpp/language/consteval', 'consteval specifier'),
    cppref('cpp/language/constinit', 'constinit specifier'),
    cpg('per11-move-computation-from-run-time-to-compile-time', 'Per.11: move computation from run time to compile time'),
  ],
};

export default {
  // ---------------------------------------------------------------- variadic templates, traits, SFINAE
  'cpp-meta': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
template <class... Ts> int count(Ts... xs) { return sizeof...(xs); }
template <class... Ts> auto sum(Ts... xs) { return (xs + ...); }
int main() {
  std::cout << count(1, 'a', 2.5) << ' ' << sum(1, 2, 3, 4) << '\n';
}`,
      ['3 10', '4 10', '3 4'],
      0,
      '3 10',
      '`Ts...` is a pack that takes any number of types: three arguments here, so `sizeof...` gives 3. The fold `(xs + ...)` expands to `1 + (2 + (3 + 4))`, which is 10.',
    ),
    explain(
      'Variadic templates and parameter packs',
      "`class... Ts` declares a template parameter pack: zero or more types. `Ts... xs` declares a pack of function parameters, and `xs...` (the dots to the right) expands it into a comma-separated list. `sizeof...(xs)` counts the elements. Before C++17 the only way to loop over a pack was recursion: peel off the first argument, handle it, and call yourself with the rest, with an overload for the empty pack as the stopping case. You will meet this shape in older code.",
      cpp`
#include <iostream>
void show() { std::cout << '\n'; }
template <class T, class... Rest> void show(T first, Rest... rest) {
  std::cout << first << ' ';
  show(rest...);
}
int main() {
  show(1, "two", 3.5);
  show();
}`,
      { output: '1 two 3.5' },
    ),
    explain(
      'Fold expressions',
      "A fold (C++17) applies an operator across a pack without recursion. `(xs + ...)` folds from the right, `(... + xs)` from the left, and `(0 + ... + xs)` starts from a value, which also gives an answer for an empty pack. `(... && xs)` is true for an empty pack. `(std::cout << ... << xs)` prints every element, and `(f(xs), ...)` calls `f` on each in order. Prefer a fold to recursion whenever one operator does the job.",
      cpp`
#include <iostream>
template <class... Ts> auto sum(Ts... xs) { return (0 + ... + xs); }
template <class... Ts> bool all(Ts... xs) { return (... && xs); }
template <class... Ts> void line(Ts... xs) { (std::cout << ... << xs) << '\n'; }
int main() {
  std::cout << sum() << ' ' << sum(1, 2, 3) << ' ' << all(true, false) << ' ';
  line("a", 1, 'b');
}`,
      { output: '0 6 0 a1b' },
    ),
    explain(
      'tuple, apply and index_sequence',
      "`std::tuple` is a pack stored as a value. `std::apply(f, t)` calls `f` with the elements of `t` as arguments, which is how a generic lambda such as `[](auto... xs)` receives them. When you need the index of each element, `std::make_index_sequence<N>` produces the numbers 0 to N-1 as a pack: a function takes `std::index_sequence<I...>` and writes `std::get<I>(t)`, expanded for every `I`. This is reading-level machinery: you will see it inside libraries.",
      cpp`
#include <iostream>
#include <tuple>
#include <utility>
template <class T, size_t... I>
int sum_tuple(const T& t, std::index_sequence<I...>) { return (std::get<I>(t) + ...); }
int main() {
  auto t = std::make_tuple(1, 2.5, 'x');
  std::apply([](auto... xs) { ((std::cout << xs << ' '), ...); }, t);
  std::cout << sum_tuple(std::make_tuple(1, 2, 3), std::make_index_sequence<3>{}) << '\n';
}`,
      { output: '1 2.5 x 6' },
    ),
    explain(
      'Type traits and if constexpr',
      "`<type_traits>` answers questions about types at compile time: `std::is_integral_v<T>`, `std::is_same_v<A, B>`, `std::remove_cvref_t<T>` (strip `const` and `&`) and `std::conditional_t<cond, A, B>` (pick a type). `if constexpr` (C++17) tests such a condition and discards the branch that is false: the discarded code is not instantiated, so it may be invalid for that `T`. One function can then do different work for different types, which replaces overloads and `enable_if`.",
      cpp`
#include <iostream>
#include <string>
#include <type_traits>
template <class T> std::string describe(T v) {
  if constexpr (std::is_integral_v<T>) return "int:" + std::to_string(v);
  else if constexpr (std::is_floating_point_v<T>) return "float";
  else return "other";
}
static_assert(std::is_same_v<std::remove_cvref_t<const int&>, int>);
int main() {
  std::conditional_t<(sizeof(int) > 2), char, short> w = 1;
  std::cout << describe(7) << ' ' << describe(2.5) << ' ' << describe("x") << ' ' << sizeof(w) << '\n';
}`,
      { output: 'int:7 float other 1' },
    ),
    explain(
      'SFINAE and enable_if: reading old code',
      "SFINAE, substitution failure is not an error: if putting the deduced types into a template's signature gives an invalid type, that template is quietly dropped from the overload set (failures inside the body are real errors). `std::enable_if_t<cond, int> = 0` is an extra parameter that exists only when `cond` holds; `decltype(t.size())` in a trailing return type removes the overload for types without `size()`. Concepts (next lesson) and `if constexpr` replace all of this, but libraries before C++20 are full of it.",
      cpp`
#include <iostream>
#include <string>
#include <type_traits>
template <class T, std::enable_if_t<std::is_integral_v<T>, int> = 0> const char* kind(T) { return "integer"; }
template <class T, std::enable_if_t<std::is_floating_point_v<T>, int> = 0> const char* kind(T) { return "float"; }
template <class T> auto len(const T& t) -> decltype(t.size()) { return t.size(); }
int len(...) { return -1; }
int main() {
  std::cout << kind(3) << ' ' << kind(2.5f) << ' ';
  std::cout << len(std::string("abc")) << ' ' << len(5) << '\n';
}`,
      { output: 'integer float 3 -1' },
    ),
    watch('Watch the fold: `count(1, \'a\', 2.5)` has a pack of three types, so `sizeof...` is 3, and `(xs + ...)` adds the four numbers of `sum(1, 2, 3, 4)`. It prints `3 10`.'),
    gotcha("Packs and traits fail with long errors: look for the first line that names your call. `if constexpr` needs a condition that depends on a template parameter; outside a template a discarded branch is still checked. In older code you will see recursive templates with an empty-pack overload, `std::enable_if` in return types or default arguments, and hand-written traits with `::value` and `::type`, which the `_v` and `_t` forms replace."),
    recap(
      '`class... Ts` is a pack of types, `xs...` expands it, `sizeof...(xs)` counts it.',
      'Folds (`(xs + ...)`, `(0 + ... + xs)`, `(std::cout << ... << xs)`) replace recursive templates.',
      '`if constexpr` discards the false branch, so one function can serve several kinds of type; traits answer questions about types.',
      'SFINAE drops an overload when its signature fails to substitute; read `enable_if` in old code and write concepts or `if constexpr` in new code.',
    ),
  ],

  // ---------------------------------------------------------------- concepts
  'cpp-concepts': [
    guess(
      'What does this program print?',
      cpp`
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
      ['int other int', 'other other other', 'int int int'],
      0,
      'int other int',
      'Both overloads accept anything that the second allows, but the first is constrained to integral types, and the more constrained one wins: `3` and `\'a\'` (a `char` is integral) print `int`, and `2.5` falls through to `other`.',
    ),
    explain(
      'Constraining a template',
      "A concept (C++20) is a named condition on template arguments. Attach it in whichever form reads best: `template <std::integral T>`, a `requires` clause after the parameters (`template <class T> requires std::floating_point<T>`), or an abbreviated parameter `std::signed_integral auto x`. A call whose arguments do not satisfy the condition is rejected with a clear message, instead of a long error from inside the body.",
      cpp`
#include <concepts>
#include <iostream>
template <std::integral T> T twice(T x) { return x * 2; }
template <class T> requires std::floating_point<T> T half(T x) { return x / 2; }
auto negate(std::signed_integral auto x) { return -x; }
int main() {
  std::cout << twice(21) << ' ' << half(5.0) << ' ' << negate(4) << '\n';
}`,
      { output: '42 2.5 -4' },
    ),
    explain(
      'Standard concepts',
      "`<concepts>` provides the common ones: `integral`, `floating_point`, `same_as`, `convertible_to`, `invocable`, `regular`, `equality_comparable`. `<ranges>` adds `std::ranges::range`, `input_range` and friends, and `<iterator>` adds `std::sortable`. A concept used by name is a `bool` value known at compile time, so you can print it or put it in a `static_assert`. Prefer a standard concept to writing your own (Core Guidelines T.11).",
      cpp`
#include <concepts>
#include <iostream>
#include <ranges>
#include <vector>
int main() {
  std::cout << std::integral<char> << std::floating_point<int> << std::same_as<int, int>;
  std::cout << std::convertible_to<int, double> << std::ranges::range<std::vector<int>>;
  std::cout << std::invocable<int (*)(int), int> << '\n';
}`,
      { output: '101111' },
    ),
    explain(
      'Writing a concept with requires',
      "`template <class T> concept Name = ...;` defines a concept from a constant expression or a `requires` expression: `requires(T a, T b) { a + b; }` is true when that code would compile. Inside you can state a simple requirement (`a + b;`), a type requirement (`typename T::value_type;`), a compound one with a constraint on the result (`{ t.size() } -> std::convertible_to<std::size_t>;`) or a nested boolean (`requires sizeof(T) > 1;`). Describe what the code needs, not how the type is built.",
      cpp`
#include <concepts>
#include <iostream>
#include <string>
#include <vector>
template <class T> concept Addable = requires(T a, T b) { a + b; };
template <class T> concept Sized = requires(const T& t) {
  { t.size() } -> std::convertible_to<std::size_t>;
  typename T::value_type;
};
int main() {
  std::cout << Addable<int> << Addable<std::vector<int>> << Sized<std::string> << Sized<int> << '\n';
}`,
      { output: '1010' },
    ),
    explain(
      'Subsumption: the more constrained overload wins',
      "When two templates both accept a call, the compiler prefers the one whose constraints imply the other's: subsumption. `std::signed_integral` is defined as `std::integral` plus a condition, so it subsumes `std::integral`, and a signed argument selects the signed overload; an unsigned one cannot, so it uses the other. Subsumption only works through concepts joined by `&&` or `||`, not through arbitrary boolean expressions, so build constraints from named concepts.",
      cpp`
#include <concepts>
#include <iostream>
template <std::integral T> const char* f(T) { return "integral"; }
template <std::signed_integral T> const char* f(T) { return "signed"; }
int main() {
  std::cout << f(1) << ' ' << f(1u) << ' ' << f(1L) << '\n';
}`,
      { output: 'signed integral signed' },
    ),
    explainErr(
      'Reading a concept error',
      "When a call fails a constraint, the compiler reports \"no matching function\" at the call (line 4 below), then a note per candidate: \"candidate template ignored: constraints not satisfied\", \"because 'double' does not satisfy 'integral'\". Read the last \"because\" note: it names the type and the failed condition. The same constraints apply to a class (`template <std::integral T> struct Counter`) and to a single member function (a trailing `requires` clause after the parameters).",
      cpp`
#include <concepts>
template <std::integral T> T twice(T x) { return x * 2; }
int main() {
  return twice(1.5);
}`,
      4,
      'no matching function',
    ),
    watch('Watch the overloads: the unconstrained `show(auto)` accepts everything, but `show(std::integral auto)` is more constrained, so it wins for `3` and for the integral `\'a\'`; `2.5` is not integral. It prints `int other int`.'),
    gotcha("A constraint is checked at the call, not inside the body: a missing operation in an unconstrained template still errors deep inside. Constraints do not check meaning (a `Sized` type may lie), so name the operations you need and no more. In older code the same job is `enable_if`, a `static_assert` in the body, or a comment that says \"T must be integral\"."),
    recap(
      'A concept names a compile-time condition; attach it as `template <C T>`, `requires C<T>` or `C auto x`.',
      'Prefer standard concepts (`std::integral`, `std::invocable`, `std::ranges::range`); a concept used by name is a `bool` constant.',
      'A `requires` expression lists operations the type must support; the more constrained overload wins (subsumption).',
      'A failed constraint reads "no matching function" plus "because ... does not satisfy ..."; the last note names the cause.',
    ),
  ],

  // ---------------------------------------------------------------- constexpr
  'cpp-constexpr': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
constexpr int sq(int x) { return x * x; }
int main() {
  constexpr int a = sq(5);
  int n = 6;
  std::cout << a << ' ' << sq(n) << '\n';
}`,
      ['25 36', 'It does not compile: `n` is not constant', '25 6'],
      0,
      '25 36',
      '`sq(5)` is evaluated by the compiler, so `a` is the constant 25. A `constexpr` function can also run at run time: `sq(n)` is an ordinary call and gives 36.',
    ),
    explain(
      'constexpr variables and functions',
      "A `constexpr` variable must be initialised by a constant expression, a value the compiler can compute, and it is `const`. A `constexpr` function can be used in such expressions when its arguments are constants, and it is still an ordinary function at run time. Where a compile-time value is required (an array size, a template argument, `static_assert`) only constant expressions are accepted. Coming from C: this replaces many `#define` constants and macro computations.",
      cpp`
#include <array>
#include <iostream>
constexpr int area(int w, int h) { return w * h; }
constexpr int N = area(2, 3);
static_assert(area(4, 5) == 20);
int main() {
  std::array<int, N> a{};
  int k = 7;
  std::cout << a.size() << ' ' << area(k, 2) << '\n';
}`,
      { output: '6 14' },
    ),
    explainErr(
      'Undefined behaviour is an error at compile time',
      "The compiler evaluates `constexpr` code itself, and it must not hit undefined behaviour: reading outside an array, dividing by zero, signed overflow or dereferencing null all make the initialisation \"not a constant expression\", so line 6 below does not compile while line 5 does. This makes `constexpr` a useful bug detector. Other limits: no input or output, no calls to functions that are not `constexpr`, and a cap on the number of steps (a loop that runs too long is rejected).",
      cpp`
constexpr int pick(int i) {
  int a[3] = {1, 2, 3};
  return a[i];
}
constexpr int ok = pick(1);
constexpr int bad = pick(5);
int main() { return ok + bad; }`,
      6,
      'constant expression',
    ),
    explain(
      'constexpr with containers (C++20)',
      "Since C++20 a `constexpr` function may use loops, local variables, `new` and the standard `std::vector` and `std::string`, as long as everything allocated is freed before the evaluation ends: the containers exist only during the compile-time call (they are transient). A `constexpr` variable of type `vector` is not allowed, but the function's result can be a number or a `std::array`. The sample counts primes below `n` with a sieve held in a vector.",
      cpp`
#include <iostream>
#include <vector>
constexpr int primes_below(int n) {
  std::vector<int> composite(n, 0);
  int count = 0;
  for (int i = 2; i < n; ++i) {
    if (composite[i]) continue;
    ++count;
    for (int j = i * 2; j < n; j += i) composite[j] = 1;
  }
  return count;
}
static_assert(primes_below(20) == 8);
int main() { std::cout << primes_below(30) << '\n'; }`,
      { output: '10' },
    ),
    explain(
      'consteval, constinit and if consteval',
      "`consteval` (C++20) makes a function that must be evaluated at compile time: every call needs constant arguments. `constinit` (C++20) on a global or static variable guarantees it is initialised statically (otherwise the program does not compile) but, unlike `constexpr`, leaves it modifiable. `if consteval` (C++23) picks a branch depending on whether the call is being evaluated at compile time, so a `constexpr` function can use a faster run-time algorithm.",
      cpp`
#include <iostream>
consteval int cube(int x) { return x * x * x; }
constinit int counter = cube(2);
constexpr int pick() {
  if consteval { return 1; }
  else { return 2; }
}
int main() {
  counter += 1;
  constexpr int k = pick();
  std::cout << counter << ' ' << cube(3) << ' ' << pick() << ' ' << k << '\n';
}`,
      { output: '9 27 2 1' },
    ),
    explain(
      'Tables computed at compile time',
      "A `constexpr` function can fill a `std::array` once, at compile time, and the program carries the finished table: no start-up cost, and `static_assert` can check it. This is the use the Core Guidelines call moving computation from run time to compile time (Per.11). In a header, write `inline constexpr int limit = 100;` so every file shares one constant. `if constexpr` (previous lesson) chooses code per type; `constexpr` computes values.",
      cpp`
#include <array>
#include <iostream>
constexpr std::array<int, 5> make() {
  std::array<int, 5> a{};
  for (int i = 0; i < 5; ++i) a[i] = i * i;
  return a;
}
constexpr auto table = make();
static_assert(table[3] == 9);
int main() { std::cout << table[4] << ' ' << table.size() << '\n'; }`,
      { output: '16 5' },
    ),
    watch('Watch the two calls: `sq(5)` initialises the `constexpr` variable, so the compiler computes it, while `sq(n)` uses a variable and runs when the program does. It prints `25 36`.'),
    gotcha("`constexpr` does not force compile-time evaluation: a call with run-time arguments runs at run time, and a `constexpr` result that is not used in a constant context may still be computed at run time. Use `consteval` or a `constexpr` variable when you need the guarantee. In older code you will see `#define` constants, template metaprogramming (`Fact<5>::value`) and `static const` members where `constexpr` is now the tool."),
    recap(
      '`constexpr` variables hold compile-time constants; `constexpr` functions also run at run time with ordinary arguments.',
      'Constant evaluation rejects undefined behaviour and I/O; C++20 allows loops and transient `std::vector`/`std::string`.',
      '`consteval` must run at compile time, `constinit` guarantees static initialisation without `const`, `if consteval` (C++23) tests the context.',
      'Compute tables with a `constexpr` function and check them with `static_assert`.',
    ),
  ],
};
