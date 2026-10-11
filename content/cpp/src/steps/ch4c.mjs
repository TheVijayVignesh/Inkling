// C++ Chapter 4, part 3: vocabulary types (optional, variant, tuple) and ranges (WP-CPP-456).
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-vocab-types': [
    cppref('cpp/utility/optional', 'std::optional'),
    cppref('cpp/utility/variant', 'std::variant'),
    cppref('cpp/utility/format/format', 'std::format (format specs)'),
    cpg('f21-to-return-multiple-out-values-prefer-returning-a-struct', 'F.21: to return multiple out values, prefer returning a struct'),
  ],
  'cpp-ranges': [
    cppref('cpp/ranges', 'Ranges library'),
    cppref('cpp/ranges/filter_view', 'std::ranges::filter_view'),
    cppref('cpp/ranges/to', 'std::ranges::to (C++23)'),
    cppref('cpp/ranges/dangling', 'std::ranges::dangling'),
  ],
};

export default {
  // ---------------------------------------------------------------- vocabulary types
  'cpp-vocab-types': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <optional>
std::optional<int> half(int n) {
  if (n % 2 != 0) return std::nullopt;
  return n / 2;
}
int main() {
  std::cout << half(8).value_or(-1) << ' ' << half(7).value_or(-1) << ' ' << half(7).has_value() << '\n';
}`,
      ['4 -1 0', '4 7 1', '4 -1 1'],
      0,
      '4 -1 0',
      '`half(8)` holds 4. `half(7)` is empty, so `value_or(-1)` gives -1 and `has_value()` is false, which prints as 0.',
    ),
    explain(
      'optional: a value or nothing',
      "`std::optional<T>` holds a `T` or nothing (`std::nullopt`). Test it with `if (opt)` or `has_value()`, read it with `*opt` or `opt->` (undefined behaviour when empty) or `value_or(fallback)`. `value()` stops the program here when empty. There is no `optional<T&>`; use a pointer. C++23 adds `transform`, `and_then` and `or_else`, which apply a function only when a value is present. Coming from Python: this is `None` made explicit in the type.",
      cpp`
#include <iostream>
#include <optional>
std::optional<int> parse(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  return std::nullopt;
}
int main() {
  if (auto d = parse('7')) std::cout << *d + 1 << ' ';
  std::cout << parse('x').has_value() << ' ';
  auto r = parse('4').transform([](int d) { return d * 2; });
  auto s = parse('z').transform([](int d) { return d * 2; });
  std::cout << r.value_or(-1) << ' ' << s.value_or(-1) << '\n';
}`,
      { output: '8 0 8 -1' },
    ),
    explain(
      'pair, tuple, and returning a struct',
      "`std::pair` has `first` and `second`; `std::tuple` holds any number of values, read with `std::get<index>(t)`. `std::tie(a, b)` makes a tuple of references, so `std::tie(a, b) = p;` assigns both. Structured bindings unpack any of them. For results you return, prefer a small named struct over a tuple (Core Guidelines F.21): the fields have names and no out-parameters are needed.",
      cpp`
#include <iostream>
#include <string>
#include <tuple>
struct Bounds {
  int lo, hi;
};
Bounds order(int a, int b) { return a < b ? Bounds{a, b} : Bounds{b, a}; }
int main() {
  auto [lo, hi] = order(9, 4);
  std::tuple<int, char, std::string> t{1, 'x', "s"};
  auto [n, c, s] = t;
  int a = 0, b = 0;
  std::tie(a, b) = std::make_pair(7, 8);
  std::cout << lo << hi << ' ' << std::get<1>(t) << c << s << n << ' ' << a + b << '\n';
}`,
      { output: '49 xxs1 15' },
    ),
    explain(
      'variant: exactly one of several types',
      "`std::variant<A, B, C>` is a type-safe union: it always holds one alternative and remembers which (`index()`, counted from 0). `std::get<T>(v)` returns it but stops the program here when another alternative is held; `std::get_if<T>(&v)` returns a pointer, or `nullptr` for a different alternative; `std::holds_alternative<T>(v)` answers yes or no. A default variant holds its first alternative.",
      cpp`
#include <iostream>
#include <string>
#include <variant>
int main() {
  std::variant<int, std::string, double> v = 2.5;
  std::cout << v.index() << ' ';
  v = std::string("hi");
  std::cout << v.index() << ' ' << std::holds_alternative<int>(v) << ' ';
  if (auto* s = std::get_if<std::string>(&v)) std::cout << *s << ' ';
  std::cout << (std::get_if<int>(&v) == nullptr) << ' ' << std::get<std::string>(v).size() << '\n';
}`,
      { output: '2 1 0 hi 1 2' },
    ),
    explain(
      'visit, the overloaded helper and monostate',
      "`std::visit(visitor, v)` calls the visitor with whatever the variant holds, and the compiler requires a case for every alternative. The usual visitor is a set of lambdas glued by the `overloaded` helper below (copy this helper; Chapter 5 explains its syntax; the second line, a deduction guide, is only needed before C++20). `std::monostate` is a do-nothing type: use it as the first alternative to mean empty. JSON libraries define their value type as a variant like this.",
      cpp`
#include <iostream>
#include <string>
#include <variant>
template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };
template <class... Ts> overloaded(Ts...) -> overloaded<Ts...>;
using Value = std::variant<std::monostate, int, std::string>;
std::string show(const Value& v) {
  return std::visit(overloaded{
    [](std::monostate) { return std::string("null"); },
    [](int i) { return std::to_string(i); },
    [](const std::string& s) { return "'" + s + "'"; }}, v);
}
int main() {
  Value a, b = 42, c = std::string("x");
  std::cout << show(a) << ' ' << show(b) << ' ' << show(c) << '\n';
}`,
      { output: "null 42 'x'" },
    ),
    explain(
      'any, reference_wrapper and choosing',
      "`std::any` holds a value of any type; `any_cast<T>(&a)` gives a pointer or `nullptr`. It throws away type information, so prefer `variant`. `std::reference_wrapper<T>` (from `std::ref`) is a copyable reference, which lets a container hold references. Choose: `optional` for maybe-absent, `variant` for one of several, `expected` (C++23) for a value or an error, `span` for a view of contiguous elements, `pair`/`tuple` for quick groups, a struct for results.",
      cpp`
#include <any>
#include <functional>
#include <iostream>
#include <vector>
int main() {
  std::any a = 3;
  std::cout << (std::any_cast<int>(&a) != nullptr) << (std::any_cast<double>(&a) != nullptr) << ' ';
  int x = 1, y = 2;
  std::vector<std::reference_wrapper<int>> refs{x, y};
  for (int& r : refs) r *= 10;
  std::cout << x << y << '\n';
}`,
      { output: '10 1020' },
    ),
    explain(
      'Formatting values: std::format and std::print',
      "`std::format(\"{} {}\", a, b)` (C++20, `<format>`) builds a `std::string`: each `{}` takes the next argument, `{0}` picks by position, and after a colon come the format specs: `>6` right-aligns in 6 columns, `<6` left, `^6` centres, `.2f` is two decimals, `#x` hex, `08` zero-pads. A `bool` shows as the word true or false. C++23 adds the functions std::print and std::println (header `<print>`), which write straight to stdout. To parse a number without exceptions, `std::from_chars(first, last, n)` (`<charconv>`) returns `{ptr, ec}`: success is `ec == std::errc{}`, and `ptr` shows where parsing stopped.",
      cpp`
#include <charconv>
#include <format>
#include <iostream>
#include <print>
#include <string>
int main() {
  std::string s = std::format("{} has {} items, total {:.2f}", "cart", 3, 7.5);
  std::cout << s << '\n';
  std::print("{:>6}|{:<6}|{:^6}|\n", "r", "l", "c");
  std::println("{0} {1} {0}", 'a', true);
  std::cout << std::format("{:#x} {:08.3f} {:+}", 255, 3.14159, 5) << '\n';
  int n = 0;
  const char* t = "42x";
  auto r = std::from_chars(t, t + 3, n);
  std::cout << n << ' ' << (r.ec == std::errc{}) << ' ' << *r.ptr << '\n';
}`,
      { output: 'cart has 3 items, total 7.50\n     r|l     |  c   |\na true a\n0xff 0003.142 +5\n42 1 x' },
    ),
    watch('Watch the optional program: `half(8)` holds 4, while `half(7)` is empty, so `value_or(-1)` supplies -1 and `has_value()` is false. It prints `4 -1 0`.'),
    gotcha("`*opt` on an empty optional and `std::get<T>` on the wrong alternative are errors the compiler cannot see: check first, or use `value_or` and `get_if`. A `variant` that you `visit` must handle every alternative. In older code you will see `boost::optional` and `boost::variant`, a `bool` return plus an out-parameter, a `-1` sentinel, and `union` with a tag field by hand."),
    recap(
      '`optional` is a value or `nullopt`: test it, then use `*`, or use `value_or`; C++23 adds `transform` and `and_then`.',
      'Return a named struct instead of out-parameters; `tuple`, `tie` and structured bindings read and assign groups.',
      '`variant` holds one alternative: `index`, `holds_alternative`, `get_if` (pointer or `nullptr`), `get` (stops on a mismatch).',
      '`visit` with `overloaded` lambdas must cover every alternative; `monostate` makes a variant empty-able.',
    ),
  ],

  // ---------------------------------------------------------------- ranges
  'cpp-ranges': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <ranges>
int main() {
  auto evens = std::views::iota(1)
             | std::views::filter([](int n) { return n % 2 == 0; })
             | std::views::take(3);
  for (int x : evens) std::cout << x << ' ';
  std::cout << '\n';
}`,
      ['2 4 6', '1 2 3', 'It never ends'],
      0,
      '2 4 6',
      '`iota(1)` is an endless 1, 2, 3...; `filter` keeps the even ones and `take(3)` stops after three, so only the first few numbers are ever produced.',
    ),
    explain(
      'Algorithms that take the whole range',
      "C++20 `std::ranges` algorithms take the container itself instead of two iterators: `std::ranges::sort(v)`, `find(v, x)`, `count(v, x)`. They also accept a projection, a function or member pointer applied to each element before comparing, so `sort(v, {}, &P::age)` sorts by `age` (`{}` means the default `<`) and `find(v, \"cy\", &P::name)` searches by name. Calls become shorter and cannot mix iterators from two containers.",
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
  std::vector<P> v{{"ann", 31}, {"bob", 25}, {"cy", 40}};
  std::ranges::sort(v, {}, &P::age);
  auto it = std::ranges::find(v, "cy", &P::name);
  std::cout << v[0].name << ' ' << (it - v.begin()) << ' ' << std::ranges::count(v, 25, &P::age) << '\n';
}`,
      { output: 'bob 2 1' },
    ),
    explain(
      'Views are lazy and joined by pipes',
      "A view describes a sequence without computing or copying it: `views::filter`, `transform`, `take`, `drop`, `reverse`, `iota`, and for maps `keys` and `values`. Join them with `|`; nothing runs until a loop pulls an element, and then only as far as needed. A view does not own its elements; it refers to the source, so it sees later changes to the source and is only valid while the source lives.",
      cpp`
#include <iostream>
#include <ranges>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3, 4, 5};
  int calls = 0;
  auto sq = v | std::views::transform([&calls](int x) { ++calls; return x * x; });
  std::cout << calls << ' ';
  for (int y : sq | std::views::take(2)) std::cout << y << ' ';
  std::cout << calls << '\n';
}`,
      { output: '0 1 4 2' },
    ),
    explainErr(
      'Dangling: a view or iterator into a temporary',
      "If a range algorithm is given a temporary container, any iterator it returns would point into an object that is destroyed at the end of the statement. The library prevents that: it returns `std::ranges::dangling` instead of an iterator, and using it does not compile (line 7 below). Name the container first. The same care applies to views: a view of a temporary, or of a source you change in the middle of iterating, is a bug.",
      cpp`
#include <algorithm>
#include <iostream>
#include <vector>
std::vector<int> load() { return {4, 5, 6}; }
int main() {
  auto it = std::ranges::find(load(), 5);
  std::cout << *it << '\n';
}`,
      7,
      'dangling',
    ),
    explain(
      'ranges::to, keys, and when to use ranges',
      "C++23 `std::ranges::to<Container>()` ends a pipeline by collecting it into a real container, which is how you keep a result after the source changes. `views::keys` walks the keys of a map. Use a range pipeline when it names the steps (filter, then transform, then take); keep a plain loop when the logic has branches or state. `views::zip` and `views::enumerate` are newer still (C++23) and not used here.",
      cpp`
#include <iostream>
#include <map>
#include <ranges>
#include <string>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3, 4, 5, 6};
  auto big = v | std::views::filter([](int x) { return x % 2 == 0; })
               | std::views::transform([](int x) { return x * 10; })
               | std::ranges::to<std::vector>();
  std::map<std::string, int> m{{"b", 2}, {"a", 1}};
  for (const auto& k : m | std::views::keys) std::cout << k;
  std::cout << ' ' << big.size() << ' ' << big[2] << '\n';
}`,
      { output: 'ab 3 60' },
    ),
    watch('Watch the pipeline: `iota(1)` has no end, yet the loop stops after three evens, because `take(3)` stops asking for more. Nothing was computed ahead of the loop. It prints `2 4 6`.'),
    gotcha("A view is not a container: it holds no copy, so a view of a temporary, or of a vector you grow while using the view, is a dangling-reference bug. Pipelines can also hide cost (each pull runs the whole chain). In older code the same logic is a loop with `if`, or `std::copy_if` into a new vector with `back_inserter`; C++20 `<ranges>` and C++23 `ranges::to` are the modern spelling."),
    recap(
      '`std::ranges::sort(v)`, `find(v, x)` and projections (`&P::age`) take the whole container.',
      'Views are lazy, non-owning and chained with `|`: `filter`, `transform`, `take`, `drop`, `reverse`, `iota`, `keys`.',
      'A range algorithm on a temporary returns `std::ranges::dangling`, and a view of a temporary is a bug.',
      'C++23 `ranges::to<Container>()` collects a pipeline into a container.',
    ),
  ],
};
