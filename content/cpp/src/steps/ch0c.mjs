// C++ Chapter 0, part 3: references, auto and initialisation (WP-CPP-01). Sources: see ch0.mjs.
import { cpp, guess, explain, explainErr, watch, gotcha, recap } from '../helpers.mjs';

export default {
  // ---------------------------------------------------------------- references
  'cpp-references': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
int main() {
  int a = 1;
  int& r = a;
  r = 5;
  std::cout << a << '\n';
}`,
      ['1', '5', 'Nothing: it does not compile'],
      1,
      '5',
      '`r` is another name for `a`, not a copy of it, so `r = 5` changes `a`.',
    ),
    explain(
      'A reference is another name',
      "`int& r = a;` makes `r` an alias for `a`. A reference must be bound when it is created, always names the same object, and can never be null. After that, `r = b` does not rebind it: it copies the value of `b` into `a`. Compared with a pointer, a reference needs no `&` to take an address and no `*` to read, and it cannot do pointer arithmetic. Use a pointer only when \"no object\" is a possible state.",
      cpp`
#include <iostream>
int main() {
  int a = 1, b = 2;
  int& r = a;
  r = b;
  r = 10;
  std::cout << a << ' ' << b << '\n';
}`,
      { output: '10 2' },
    ),
    explain(
      'Reference parameters',
      "A parameter of type `int&` is an alias for the caller's variable, so a function can change it with no pointers at the call site: `swap_ints(x, y)`, not `swap_ints(&x, &y)`. Coming from C, this replaces most pointer parameters. Coming from Java or Python, note that a plain `int` or `std::string` parameter is a copy; only the `&` makes it shared.",
      cpp`
#include <iostream>
void swap_ints(int& x, int& y) {
  int tmp = x;
  x = y;
  y = tmp;
}
int main() {
  int p = 3, q = 8;
  swap_ints(p, q);
  std::cout << p << ' ' << q << '\n';
}`,
      { output: '8 3' },
    ),
    explain(
      'const& for big read-only arguments',
      "Copying a long string to read it wastes time. `const std::string&` passes the original with no copy and forbids changing it. A `const&` parameter also accepts temporaries such as the literal `\"banana\"`, which a plain `std::string&` refuses. The rule of thumb: cheap types (`int`, `double`, pointers) by value, big read-only objects by `const&`, and results returned by value. `std::string_view` (last lesson) is the other choice for text.",
      cpp`
#include <iostream>
#include <string>
std::size_t vowels(const std::string& s) {
  std::size_t n = 0;
  for (char c : s)
    if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') n++;
  return n;
}
int main() {
  std::string w = "queue";
  std::cout << vowels(w) << ' ' << vowels("banana") << '\n';
}`,
      { output: '4 3' },
    ),
    explain(
      'Returning references',
      "A function can return a reference, so a call can be assigned to. This is safe only when the object outlives the call, such as an element of a container the caller passed in. Returning a reference to a local variable is a bug: the local is destroyed at the closing brace and the reference dangles. Return by value (a copy, often free through move and elision, covered in Chapter 2) unless you are handing back part of something that lives on.",
      cpp`
#include <iostream>
#include <vector>
int& slot(std::vector<int>& v, std::size_t i) {
  return v[i];
}
int main() {
  std::vector<int> v = {1, 2, 3};
  slot(v, 1) = 99;
  std::cout << v[0] << ' ' << v[1] << ' ' << v[2] << '\n';
}`,
      { output: '1 99 3' },
    ),
    explain(
      'References in loops and members',
      "A range-for variable is a copy unless you write `&`: `for (int x : v)` changes copies, `for (int& x : v)` changes the elements. `auto` (next lesson) asks the compiler to fill in the type; `const auto&` reads each element without copying it. A struct may hold a reference member, which must be set when the object is built and keeps the original alive no longer than it already lived. Chapter 1 shows how a class sets such members.",
      cpp`
#include <iostream>
#include <string>
#include <vector>
struct Label { const std::string& text; };
int main() {
  std::vector<int> v = {1, 2, 3};
  for (int x : v) { x *= 10; std::cout << x << ' '; }
  for (int& x : v) x += 1;
  std::string name = "total";
  Label l{name};
  std::cout << v[0] << v[1] << v[2] << ' ' << l.text << '\n';
}`,
      { output: '10 20 30 234 total' },
    ),
    watch('Watch the alias: `r` is bound to `a`, `r = b` copies 2 into `a` (it does not rebind `r`), and the last assignment writes 10. It prints `10 2`.'),
    gotcha("Never return a reference or pointer to a local variable or to a temporary: `const std::string& name() { std::string s = \"x\"; return s; }` hands back a dangling reference (undefined behaviour; on this runner it silently reads freed stack). A reference is also not a copy when you store it: a reference member keeps pointing at the original, so the original must outlive the object. Coming from C: `T*` can be null and reseated, `T&` cannot."),
    recap(
      'A reference is a permanent alias: bound once, never null, `r = b` copies a value.',
      'Use `T&` to change the caller\'s object and `const T&` to read a big one without copying.',
      'Returning a reference is safe only for objects that outlive the call, never for locals.',
      'Range-for copies each element unless the variable is written `T&` or `const auto&`.',
    ),
  ],

  // ---------------------------------------------------------------- auto and initialisation
  'cpp-auto-init': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
int main() {
  auto x = 7 / 2;
  auto y = 7 / 2.0;
  std::cout << x << ' ' << y << '\n';
}`,
      ['3 3.5', '3.5 3.5', '3 3'],
      0,
      '3 3.5',
      '`auto` takes the type of the initialiser: `7 / 2` is an `int` (3), `7 / 2.0` is a `double` (3.5).',
    ),
    explain(
      'auto: let the compiler fill in the type',
      "`auto x = expr;` gives `x` the type of `expr`, so it needs an initialiser. It is for long type names and for code where the type is obvious, not a way to hide a type that matters. `auto` drops `const` and references: `auto a = c;` is a plain copy. Write `auto&` for an alias and `const auto&` for a read-only one. The type is still fixed at compile time; this is not Python's dynamic typing.",
      cpp`
#include <iostream>
int main() {
  const int c = 5;
  auto a = c;
  a++;
  auto& r = a;
  r += 10;
  std::cout << a << ' ' << c << '\n';
}`,
      { output: '16 5' },
    ),
    explain(
      'Initialisation forms',
      "`int x;` leaves a local `int` uninitialised: reading it is undefined behaviour. `int x{};` value-initialises it to zero. `int x = 3;`, `int x(3);` and `int x{3};` all give 3, but the braces form refuses to lose information (next part). Class types are built the same ways: `std::string s(3, 'a')` is \"aaa\". Prefer initialising every variable where you declare it, and `{}` for \"zero or empty\".",
      cpp`
#include <iostream>
#include <string>
int main() {
  int a{};
  int b = 3;
  int c(4);
  int d{5};
  std::string s(3, 'a');
  std::cout << a << b << c << d << ' ' << s << '\n';
}`,
      { output: '0345 aaa' },
    ),
    explainErr(
      'Braces refuse narrowing',
      "A narrowing conversion can lose information, such as `double` to `int`. With `=` a constant such as 3.5 compiles with a clang warning, and a variable compiles silently (3.5 becomes 3 either way). With braces it is an error, which makes `{}` the safer way to initialise. In the example, line 3 does not compile; `int ok = 3.5;` on line 2 does. Constants that fit are allowed: `unsigned char u{200};` is fine, `unsigned char u{-1};` is not.",
      cpp`
int main() {
  int ok = 3.5;
  int bad{3.5};
  return ok + bad;
}`,
      3,
      'narrow',
    ),
    explain(
      '() against {} for containers, and aggregates',
      "Parentheses call a constructor with those arguments, braces list the contents when the type accepts a list. So `std::vector<int> a(3, 4)` is three 4s but `std::vector<int> b{3, 4}` is the two elements 3 and 4. A struct with only public fields (an aggregate) is initialised field by field with braces; C++20 adds designated initialisers, `P{.x = 1, .y = 2}`, with the fields in declaration order.",
      cpp`
#include <iostream>
#include <vector>
struct P { int x; int y; };
int main() {
  std::vector<int> a(3, 4);
  std::vector<int> b{3, 4};
  P p{1, 2};
  P q{.x = 7, .y = 8};
  std::cout << a.size() << b.size() << ' ' << p.x << p.y << ' ' << q.x << q.y << '\n';
}`,
      { output: '32 12 78' },
    ),
    explain(
      'nullptr and bool',
      "`nullptr` is the null pointer: it has its own type and converts to any pointer type, but not to an integer. Older code wrote `NULL`, which is just the integer 0, so a call `f(NULL)` could pick an `int` overload by mistake. `bool` is a real type with the values `true` and `false`; a pointer in a condition is false when null, so `if (p)` means \"p is not null\". Modern C++ code uses `nullptr` everywhere.",
      cpp`
#include <iostream>
int main() {
  int n = 4;
  int* p = nullptr;
  std::cout << (p == nullptr) << ' ' << bool(p) << '\n';
  p = &n;
  if (p) std::cout << *p << '\n';
}`,
      { output: '1 0\n4' },
    ),
    explain(
      'Structured bindings (C++17)',
      "A structured binding splits a pair (`std::pair` holds two values), a struct or an array into named parts: `auto [a, b] = p;`. The names are copies unless you write `auto& [a, b] = p;`, which makes them aliases for the parts. Fields are bound in declaration order. You will read `for (const auto& [key, value] : map)` constantly in real code (Chapter 4 covers maps).",
      cpp`
#include <iostream>
#include <string>
#include <utility>
int main() {
  std::pair<int, std::string> p{1, "one"};
  auto [n, name] = p;
  n = 50;
  auto& [m, label] = p;
  m = 2;
  std::cout << n << ' ' << name << ' ' << p.first << ' ' << label << '\n';
}`,
      { output: '50 one 2 one' },
    ),
    watch('Watch each form: `a{}` is 0, and `b`, `c` and `d` get 3, 4 and 5 by `=`, parentheses and braces. The string `s(3, \'a\')` repeats a letter. It prints `0345 aaa`.'),
    gotcha("`auto` copies: `auto s = names[0];` makes a copy of the string, so write `const auto& s = names[0];` to look at it for free. Braces can surprise too: `std::vector<int> v{5};` is one element holding 5, while `std::vector<int> v(5);` is five zeros. Older code wrote `NULL` and `0` for null pointers, and `std::vector<int>::const_iterator` where `const auto&` or range-for does the job today."),
    recap(
      '`auto` takes the initialiser\'s type and drops `const` and `&`; use `auto&` or `const auto&` to keep them.',
      '`T x{};` zeroes; `T x;` of a built-in type is uninitialised; braces forbid narrowing.',
      '`vector<int>(3, 4)` is three 4s but `vector<int>{3, 4}` is two elements.',
      '`nullptr` is the null pointer; structured bindings name the parts of a pair or struct.',
    ),
  ],
};
