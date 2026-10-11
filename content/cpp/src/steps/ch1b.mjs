// C++ Chapter 1, part 2: overloading and conversions (WP-CPP-01). Every sample is compiled and run by build-stage1.mjs.
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref } from '../helpers.mjs';

export const sources = {
  'cpp-overloading': [
    cppref('cpp/language/overload_resolution', 'Overload resolution'),
    cppref('cpp/language/operators', 'Operator overloading'),
    cppref('cpp/language/default_comparisons', 'Default comparisons (operator<=>)'),
    cppref('cpp/language/friend', 'friend declaration'),
  ],
  'cpp-conversions': [
    cppref('cpp/language/implicit_conversion', 'Implicit conversions'),
    cppref('cpp/language/explicit_cast', 'Explicit type conversion (cast notation)'),
    cppref('cpp/language/enum', 'Enumeration declaration (enum class)'),
    cppref('cpp/utility/to_underlying', 'std::to_underlying (C++23)'),
  ],
};

export default {
  // ---------------------------------------------------------------- overloading
  'cpp-overloading': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
void show(int) { std::cout << "int "; }
void show(double) { std::cout << "double "; }
int main() {
  show('a');
  show(2.5f);
  show(7);
  std::cout << '\n';
}`,
      ['int double int', 'double double int', 'It does not compile: the call is ambiguous'],
      0,
      'int double int',
      'A `char` is promoted to `int`, and a `float` is promoted to `double`; a promotion beats a conversion, so each call has one clear best match.',
    ),
    explain(
      'Same name, different parameters',
      "Functions may share a name if their parameter lists differ. The compiler chooses at compile time by ranking how each argument matches: an exact match is best, then a promotion (`bool`, `char` or `short` to `int`, `float` to `double`), then any other conversion (`int` to `double`, `int` to `long`). The best overall match wins; the return type plays no part. A non-template function also beats a template that matches equally well (templates come in Chapter 5).",
      cpp`
#include <iostream>
void put(int) { std::cout << "int "; }
void put(long) { std::cout << "long "; }
void put(const char*) { std::cout << "text "; }
void put(bool) { std::cout << "bool "; }
int main() {
  put(1);
  put(1L);
  put("hi");
  put(true);
  put('c');
  std::cout << '\n';
}`,
      { output: 'int long text bool int' },
    ),
    explainErr(
      'Ambiguity and = delete',
      "When two candidates are equally good, the call is ambiguous and does not compile. Here `1` is an `int`, and both `int` to `long` and `int` to `float` are plain conversions, so neither wins (line 4). You can add an overload or a cast to decide it. The opposite tool is `= delete`: a deleted overload still takes part in the ranking, and if it wins, the call is an error. `void put(double) = delete;` is the way to forbid a silent conversion.",
      cpp`
void pick(long) {}
void pick(float) {}
int main() {
  pick(1);
}`,
      4,
      'ambiguous',
    ),
    explain(
      'Operators are functions',
      "`a + b` means `a.operator+(b)` or `operator+(a, b)`, so your own types can use operators. Keep the meaning natural. Write an operator as a member when it needs the left object (`+=`, `[]`, `=`); write it as a non-member when the left operand is not your type, like `std::ostream << Pt`. Return the stream by reference so `<<` chains. Make `+` from `+=` if both exist. Do not overload `&&`, `||`, `,` or unary `&`: the built-in meaning cannot be copied.",
      cpp`
#include <iostream>
struct Pt {
  int x, y;
  Pt operator+(const Pt& o) const { return {x + o.x, y + o.y}; }
  bool operator==(const Pt& o) const { return x == o.x && y == o.y; }
};
std::ostream& operator<<(std::ostream& os, const Pt& p) {
  return os << '(' << p.x << ',' << p.y << ')';
}
int main() {
  Pt a{1, 2}, b{3, 4};
  std::cout << a + b << ' ' << (a == b) << '\n';
}`,
      { output: '(4,6) 0' },
    ),
    explain(
      '++, () and []',
      "The prefix `++t` is `operator++()` and returns the updated object by reference. The postfix `t++` is `operator++(int)`, where the unused `int` only marks it as postfix; it returns a copy of the old value, so it costs a copy and `++t` is the better habit. `operator()` makes an object callable like a function. `operator[]` indexes; returning `int&` lets `t[1] = 9` assign.",
      cpp`
#include <iostream>
class Ticker {
 public:
  Ticker& operator++() { ++n_; return *this; }
  Ticker operator++(int) { Ticker old = *this; ++n_; return old; }
  int operator()(int scale) const { return n_ * scale; }
  int& operator[](int i) { return hist_[i]; }
 private:
  int n_ = 0;
  int hist_[2] = {7, 8};
};
int main() {
  Ticker t;
  ++t;
  t++;
  Ticker u = t++;
  std::cout << t(10) << ' ' << u(10) << ' ' << t[1] << '\n';
}`,
      { output: '30 20 8' },
    ),
    explain(
      'Comparisons with a defaulted <=> (C++20)',
      "Writing six comparison operators by hand is tedious. In C++20, `auto operator<=>(const Ver&) const = default;` makes the compiler write them: it compares the members in declaration order and stops at the first difference. It also provides `==`, and `<`, `<=`, `>` and `>=` are rewritten from `<=>`. You need `#include <compare>`. Older code wrote `operator<` by hand and derived the rest from it.",
      cpp`
#include <compare>
#include <iostream>
struct Ver {
  int major;
  int minor;
  auto operator<=>(const Ver&) const = default;
};
int main() {
  Ver a{1, 9}, b{2, 0};
  std::cout << (a < b) << (a == b) << (a >= b);
  std::cout << ' ' << (Ver{1, 2} < Ver{1, 3}) << '\n';
}`,
      { output: '100 1' },
    ),
    explain(
      'friend gives a non-member access',
      "A function declared `friend` inside a class may read the class's private members although it is not a member. It is how a non-member `operator<<` prints private data. Defining it in the class body, as below, is a common shortcut: it is still a non-member function, found when `<<` is used on a `Money`. Use `friend` sparingly, only for operators that are logically part of the class's interface.",
      cpp`
#include <iostream>
class Money {
 public:
  explicit Money(int c) : cents_(c) {}
  friend std::ostream& operator<<(std::ostream& os, const Money& m) {
    return os << m.cents_ / 100 << '.' << (m.cents_ % 100 < 10 ? "0" : "") << m.cents_ % 100;
  }
 private:
  int cents_;
};
int main() {
  std::cout << Money(1205) << ' ' << Money(399) << '\n';
}`,
      { output: '12.05 3.99' },
    ),
    watch('Watch `a + b`: it calls `operator+`, which builds a new `Pt` from the sums, and `<<` then prints it through the stream operator. It prints `(4,6) 0`.'),
    gotcha("When in doubt about an overload, check the ranking: an argument that matches nothing exactly may be ambiguous, and a deleted overload that wins is still a compile error. Make `+` a non-member when `5 + money` must work, because a member needs your type on the left. C++20 rewrites `==` and `<=>`, so a member `==` already accepts `5 == money` when the constructor is not `explicit`. Older code wrote `operator<` and `operator==` by hand, and `operator void*` or `operator!` for truth tests."),
    recap(
      'The compiler ranks conversions: exact match, then promotion, then conversion; ties are an ambiguity error.',
      '`= delete` removes an overload; a deleted function that wins makes the call an error.',
      'Operators are functions: `<<` is a non-member that returns the stream; prefix `++` returns a reference, postfix a copy.',
      'A defaulted `<=>` compares members in order and supplies all six comparisons.',
    ),
  ],

  // ---------------------------------------------------------------- conversions
  'cpp-conversions': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
int main() {
  double x = 3.9;
  int i = x;
  double d = 7 / 2;
  std::cout << i << ' ' << d << '\n';
}`,
      ['3 3', '4 3.5', '3 3.5'],
      0,
      '3 3',
      'Converting a `double` to `int` drops the fraction. And `7 / 2` is integer division (3) before it is stored in a `double`.',
    ),
    explain(
      'Implicit conversions',
      "The compiler converts silently in many places. Small integer types are promoted to `int` in arithmetic; when an `int` meets a `double`, the `int` becomes a `double` (so `a / 2.0` is exact while `a / 2` is integer division); a `double` assigned to an `int` loses its fraction; any number or pointer becomes `bool` in a condition. A one-argument constructor that is not `explicit` is an implicit conversion too. Only brace initialisation refuses narrowing.",
      cpp`
#include <iostream>
int main() {
  int a = 7;
  double x = 3.9;
  int i = x;
  double r = a / 2;
  double q = a / 2.0;
  char c = 'a';
  int up = c + 1;
  std::cout << i << ' ' << r << ' ' << q << ' ' << up << '\n';
}`,
      { output: '3 3 3.5 98' },
    ),
    explain(
      'Named casts',
      "When you want a conversion, say so with a named cast. `static_cast<T>(x)` performs the well-defined conversions between related types. `const_cast` removes `const` and `reinterpret_cast` reinterprets bits: both are red flags in review. `dynamic_cast` is for class hierarchies (Chapter 3). The old C cast `(T)x` tries `const_cast`, then `static_cast`, then `reinterpret_cast`, and uses the first that compiles, so it can do the dangerous ones silently. Core Guidelines advise against it.",
      cpp`
#include <iostream>
int main() {
  double d = 3.9;
  int n = static_cast<int>(d);
  double avg = static_cast<double>(7) / 2;
  char c = static_cast<char>(65);
  std::cout << n << ' ' << avg << ' ' << c << '\n';
}`,
      { output: '3 3.5 A' },
    ),
    explain(
      'Signed and unsigned',
      "When a signed and an unsigned `int` (or two integer types of the same size) meet, the signed one is converted to unsigned; a wider signed type such as `long long` wins instead: `-1` becomes the largest value, and `-1 + 1u` wraps to 0. Unsigned arithmetic is defined to wrap around (modulo 2 to the power of the width), so an `unsigned char` holding 250 plus 10 becomes 4. Signed overflow is undefined behaviour, a difference worth remembering. Integer division truncates toward zero, and `%` takes its sign from the left operand: `-7 / 2` is -3 and `-7 % 2` is -1. The `-Wconversion` flag warns about silent narrowing; this runner does not enable it.",
      cpp`
#include <iostream>
int main() {
  int a = -1;
  unsigned b = 1;
  unsigned char c = 250;
  c += 10;
  std::cout << a + b << ' ' << static_cast<int>(c) << ' ';
  std::cout << -7 / 2 << ' ' << -7 % 2 << '\n';
}`,
      { output: '0 4 -3 -1' },
    ),
    explain(
      'enum class and using (std::to_underlying is C++23)',
      "A plain C `enum` leaks its names into the enclosing scope and converts to `int` silently. An `enum class` keeps its names inside (`Color::Blue`) and does not convert to an integer implicitly; you must ask with `static_cast<int>(c)`, or with `std::to_underlying(c)` from `<utility>` (C++23), which uses the enum's own underlying type. `enum class Color : unsigned char` fixes that type. `using Id = unsigned;` names a type, and replaces the old `typedef unsigned Id;`.",
      cpp`
#include <iostream>
#include <utility>
enum class Color : unsigned char { Red, Green = 5, Blue };
using Id = unsigned;
int main() {
  Color c = Color::Blue;
  Id id = 7;
  std::cout << static_cast<int>(c) << ' ';
  std::cout << std::to_underlying(Color::Green) + id << '\n';
}`,
      { output: '6 12' },
    ),
    watch('Watch the conversions: `x` is cut to 3 when stored in `i`, `a / 2` is integer division, `a / 2.0` is exact, and `c + 1` is an `int`. It prints `3 3 3.5 98`.'),
    gotcha("Mixing `size()` (unsigned) with a negative `int` gives wrong answers without an error, and `double` to `int` assignments hide a lost fraction: turn on `-Wconversion` in your own builds. Older code used C casts like `(int)x`, `typedef`, and plain `enum`s that convert to `int` silently. When you read `reinterpret_cast` or `const_cast`, look for the reason."),
    recap(
      'Arithmetic promotes small types and converts `int` to `double`; assigning `double` to `int` truncates.',
      'Use `static_cast` when you mean a conversion; avoid C casts, `const_cast` and `reinterpret_cast`.',
      'Mixing signed and unsigned converts to unsigned; unsigned arithmetic wraps, signed overflow is undefined.',
      '`enum class` does not convert implicitly; `using` names a type.',
    ),
  ],
};
