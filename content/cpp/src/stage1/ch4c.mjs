// C++ Chapter 4, part 3: vocabulary types and ranges (WP-CPP-456). Predict-output keys are filled by the build.
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

const OVERLOADED = 'template <class... Ts> struct overloaded : Ts... { using Ts::operator()...; };';

export default [
  {
    concept: 'cpp-vocab-types',
    lesson: {
      mentalModel: 'optional is a value or nullopt (test it, then *opt, or value_or); variant holds exactly one alternative (index, holds_alternative, get_if gives a pointer or nullptr, get stops on a mismatch); visit with overloaded lambdas must cover every alternative and monostate makes a variant empty-able. tuple, tie and structured bindings group values, but a named struct is the better return type. any and reference_wrapper are rarer tools.',
      snippet: cpp`
#include <iostream>
#include <optional>
std::optional<int> half(int n) {
  if (n % 2 != 0) return std::nullopt;
  return n / 2;
}
int main() {
  std::cout << half(8).value_or(-1) << ' ' << half(7).value_or(-1) << ' ' << half(7).has_value() << '\n';
}`,
      gotcha: 'Dereferencing an empty optional and calling get<T> for the wrong alternative are mistakes the compiler cannot see: test first, or use value_or and get_if.',
    },
    questions: [
      po('a', 1, 'A lookup may fail and the result is formatted. What does this program print?', cpp`
#include <format>
#include <iostream>
#include <optional>
#include <string>
std::optional<std::string> find_user(int id) {
  if (id == 1) return "ann";
  return std::nullopt;
}
int main() {
  std::string a = find_user(1).value_or("?");
  std::string b = find_user(2).value_or("?");
  std::cout << std::format("{}:{:>3}|{:<3}|{}", a, b, a, find_user(2).has_value()) << '\n';
}`, ['`find_user(2)` is empty; `{}` prints a `bool` as a word, and `>3` pads on the left.']),
      po('b', 2, 'Values are grouped with `tie` and `tuple`. What does this program print?', cpp`
#include <iostream>
#include <tuple>
#include <utility>
int main() {
  int lo = 0, hi = 0;
  std::tie(lo, hi) = std::make_pair(2, 9);
  auto t = std::make_tuple(lo, 'x', hi);
  std::cout << std::get<1>(t) << std::get<2>(t) << std::tuple_size_v<decltype(t)> << '\n';
}`, ['`std::get<1>` is the second element; `tuple_size_v` counts them.']),
      mcq('c', 2, 'A parser returns either an `int` or an error message, and always one of the two. Which type states that most directly?', [
        '`std::variant<int, std::string>`',
        '`std::optional<int>`',
        '`std::any`',
        '`std::pair<int, std::string>`',
      ], 0, ['`optional` cannot carry a message; `pair` always holds both values.'],
        reason('The lesson and Tour ch. 15: variant models one of several alternatives; optional has no room for a message, any loses the type, pair holds both values at once. (C++23 std::expected is the dedicated result type and is covered in the error-handling lesson.)')),
      po('d', 3, 'A variant changes its alternative. What does this program print?', cpp`
#include <iostream>
#include <string>
#include <variant>
int main() {
  std::variant<char, std::string, double> v = 'q';
  std::cout << v.index() << ' ';
  v = 1.5;
  std::cout << v.index() << std::holds_alternative<double>(v) << ' ';
  v = std::string("go");
  std::cout << (std::get_if<char>(&v) == nullptr) << std::get<std::string>(v) << '\n';
}`, ['`index()` counts alternatives from zero.']),
      sa('e', 3, 'What does `std::get_if<T>(&v)` return when the variant currently holds a different alternative? (one word)', ['nullptr', 'a null pointer', 'null pointer', 'null', 'a nullptr'], ['It returns a pointer, so it can say "no".'],
        { checks: [{ code: cpp`
#include <iostream>
#include <variant>
int main() {
  std::variant<int, double> v = 1;
  std::cout << (std::get_if<double>(&v) == nullptr) << '\n';
}`, output: '1' }] }),
      mcq('f', 3, `The call below omits the handler for \`std::string\`. What happens?\n\`\`\`cpp\n${OVERLOADED}\nstd::variant<int, std::string> v = 1;\nstd::visit(overloaded{[](int) {}}, v);\n\`\`\``, [
        'It compiles, and the string case does nothing',
        'It compiles, and throws `bad_variant_access` if the variant holds a string',
        'It does not compile: `visit` needs a case for every alternative',
        'It compiles with a warning about the missing case',
      ], 2, ['The compiler checks every alternative, not just the one held now.'],
        { checks: [{ code: cpp`
#include <string>
#include <variant>
${OVERLOADED}
int main() {
  std::variant<int, std::string> v = 1;
  std::visit(overloaded{[](int) {}}, v);
}`, error: 'exhaustive' }] }),
      fix('g', 4, 'Every alternative is handled, but the program should print `6` and does not compile. Which line is wrong?', cpp`
#include <iostream>
#include <string>
#include <variant>
${OVERLOADED}
int main() {
  std::variant<int, std::string> v = 3;
  auto r = std::visit(overloaded{[](int i) { return i * 2; },
                                 [](const std::string& s) { return s; }}, v);
  std::cout << r << '\n';
}`, [7, 8], ['All branches of a `visit` must return the same type.'], { line: 8, text: '                                 [](const std::string& s) { return int(s.size()); }}, v);' }, '6'),
    ],
  },

  {
    concept: 'cpp-ranges',
    lesson: {
      mentalModel: 'std::ranges algorithms take the whole container and accept projections (sort(v, {}, &P::age)). Views (filter, transform, take, drop, reverse, iota, keys) are lazy, do not own their elements, and chain with |; nothing runs until a loop pulls elements. A view of a temporary or a changed source is a bug, and ranges algorithms on temporaries return std::ranges::dangling. C++23 ranges::to collects a pipeline into a container.',
      snippet: cpp`
#include <iostream>
#include <ranges>
int main() {
  auto evens = std::views::iota(1)
             | std::views::filter([](int n) { return n % 2 == 0; })
             | std::views::take(3);
  for (int x : evens) std::cout << x << ' ';
  std::cout << '\n';
}`,
      gotcha: 'A view holds no copy: a view of a temporary or of a container you change while using it is a dangling bug. Collect with ranges::to (C++23) when you need to keep the result.',
    },
    questions: [
      po('a', 1, 'Views are chained with pipes. What does this program print?', cpp`
#include <iostream>
#include <ranges>
#include <vector>
int main() {
  std::vector<int> v{5, 6, 7, 8, 9};
  for (int x : v | std::views::drop(1) | std::views::take(3) | std::views::reverse) std::cout << x << ' ';
  std::cout << '\n';
}`, ['`drop(1)` skips 5, `take(3)` keeps 6 7 8, and `reverse` flips them.']),
      po('b', 2, 'A filter view is asked for its first element only. What does this program print?', cpp`
#include <iostream>
#include <ranges>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3, 4};
  int tests = 0;
  auto big = v | std::views::filter([&tests](int x) { ++tests; return x > 2; });
  int first = *big.begin();
  std::cout << first << ' ' << tests << '\n';
}`, ['Finding the first match tests every element up to and including it.']),
      mcq('c', 2, 'Which statement about `std::views::transform` is true?', [
        'It copies the source into a new container before the loop starts',
        'It sorts the elements as it goes',
        'It is lazy and does not own the elements: it computes each value when the loop asks for it',
        'It keeps working after its source container is destroyed',
      ], 2, ['A view is a description of a sequence, not a container.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <ranges>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3};
  int calls = 0;
  auto t = v | std::views::transform([&calls](int x) { ++calls; return x; });
  std::cout << calls << ' ' << *t.begin() << ' ' << calls << '\n';
}`, output: '0 1 1' }], reasoning: 'cppreference ranges and transform_view: views are lazy, O(1) to copy and move, and refer to their underlying range, which must outlive them; the run shows no element is processed until the view is iterated.' }),
      po('d', 3, 'A view is created, then its source grows. What does this program print?', cpp`
#include <iostream>
#include <ranges>
#include <vector>
int main() {
  std::vector<int> v{1, 2};
  auto dbl = v | std::views::transform([](int x) { return x * 2; });
  v.push_back(5);
  for (int x : dbl) std::cout << x << ' ';
  std::cout << '\n';
}`, ['The view refers to the vector, not to a copy of it.']),
      sa('e', 3, 'Which C++23 function collects a view pipeline into a real container such as a `std::vector`? (Give its name, with `std::ranges::` or without.)', ['std::ranges::to', 'ranges::to', 'to', 'std::ranges::to<std::vector>', 'ranges::to<std::vector>', 'to<std::vector>', 'std::ranges::to()', 'ranges::to()'], ['It is the last stage of a pipe.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <ranges>
#include <vector>
int main() {
  std::vector<int> v{1, 2, 3};
  auto w = v | std::views::reverse | std::ranges::to<std::vector>();
  std::cout << w.front() << '\n';
}`, output: '3' }] }),
      fix('f', 4, 'The program should print the largest score, `9`. It does not compile. Which line is wrong?', cpp`
#include <algorithm>
#include <iostream>
#include <vector>
int main() {
  std::vector<int> scores{3, 9, 4};
  auto m = std::ranges::max_element(std::vector<int>(scores));
  std::cout << *m << '\n';
}`, [6], ['The call receives a temporary copy, so the result would dangle.'], { line: 6, text: '  auto m = std::ranges::max_element(scores);' }, '9'),
    ],
  },
];
