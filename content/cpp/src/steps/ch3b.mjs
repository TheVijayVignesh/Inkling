// C++ Chapter 3 · Polymorphism and errors, part 2: errors without exceptions, and exception safety (WP-CPP-23). The runner compiles with
// -fno-exceptions, so try/catch/throw are compile errors here: the exception material is reading, with each claim tied to a source.
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-exceptions': [
    cppref('cpp/language/exceptions', 'Exceptions: throw, try and catch'),
    cppref('cpp/utility/optional', 'std::optional'),
    cppref('cpp/utility/expected', 'std::expected (C++23)'),
    link('Google C++ Style Guide: Exceptions', 'https://google.github.io/styleguide/cppguide.html#Exceptions'),
  ],
  'cpp-exception-safety': [
    cppref('cpp/language/noexcept_spec', 'noexcept specifier'),
    cppref('cpp/language/destructor', 'Destructors (implicitly noexcept)'),
    cppref('cpp/error/assert', 'assert'),
    cpg('re-noexcept', 'E.12: use noexcept when exiting a function because of a throw is impossible or unacceptable'),
  ],
};

export default {
  // ---------------------------------------------------------------- errors
  'cpp-exceptions': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <optional>
std::optional<int> parse_digit(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  return std::nullopt;
}
int main() {
  std::cout << parse_digit('7').value_or(-1) << ' ';
  std::cout << parse_digit('x').value_or(-1) << '\n';
}`,
      ['7 -1', '7 0', 'It does not compile'],
      0,
      '7 -1',
      "An `optional<int>` holds an `int` or nothing. `value_or(-1)` gives the stored digit for `'7'`, and the fallback `-1` for `'x'`, where the function returned `std::nullopt`.",
    ),
    explainErr(
      'Exceptions: what they are (not run here)',
      "An exception moves an error up the call stack. `throw std::runtime_error(\"bad\");` throws an object, by value; control leaves each function in turn, running the destructors of its locals (stack unwinding), until a `try` block has a matching `catch`. Handlers are tried in order and the first match wins, so list derived types first; catch by `const&`. `catch (...)` matches anything, a bare `throw;` rethrows the same exception object, not a copy, and no match means `std::terminate`. `std::exception` has `what()`; derive your own: `struct ParseError : std::runtime_error { using std::runtime_error::runtime_error; };`. Exceptions are off here, so lines 3 and 4 fail to compile.",
      cpp`
#include <stdexcept>
int main() {
  try {
    throw std::runtime_error("bad input");
  } catch (const std::exception& e) {
    return 1;
  }
}`,
      4,
      'exceptions disabled',
    ),
    explain(
      'What the standard library does here instead',
      "In a normal build `v.at(i)` out of range throws `out_of_range`, `std::stoi(\"abc\")` throws `invalid_argument`, and a failed `new` throws `bad_alloc`. With exceptions off, this runner's library cannot throw: it prints a line such as `out_of_range was thrown in -fno-exceptions mode` on the error stream and the program stops, with earlier output kept. `assert(cond)` from `<cassert>` also prints a diagnostic and calls `abort()` when `cond` is false. All of these are defined behaviour, and a good way to report programmer mistakes. They are not a way to handle input that is often wrong.",
      cpp`
#include <iostream>
#include <string>
#include <vector>
int main() {
  std::vector<int> v = {10, 20, 30};
  std::cout << v.at(1) << ' ' << std::stoi("42") << '\n';
}`,
      { output: '20 42' },
    ),
    explain(
      'Error codes and out-parameters',
      "The oldest way: a function returns a status and passes the result back through a reference. The caller must remember to look. An `enum class` gives the codes names (a plain `enum` counts from 0, so its first name is 0, which is false in `if (status)`: compare with `== Status::ok`), and `[[nodiscard]]` (C++17) makes the compiler warn when a caller ignores the returned status. C functions use the same shape with `-1` and `errno`. Weakness: nothing in the type shows that `out` is garbage after an error. (`for (int n : {40, 500, -1})` visits each value in the braced list.)",
      cpp`
#include <iostream>
enum class Err { ok, negative, too_big };
[[nodiscard]] Err half(int n, int& out) {
  if (n < 0) return Err::negative;
  if (n > 100) return Err::too_big;
  out = n / 2;
  return Err::ok;
}
int main() {
  int r = 0;
  for (int n : {40, 500, -1}) {
    if (half(n, r) == Err::ok) std::cout << r << ' ';
    else std::cout << "err ";
  }
  std::cout << '\n';
}`,
      { output: '20 err err' },
    ),
    explain(
      'std::optional: a value or nothing',
      "`std::optional<T>` (C++17, `<optional>`) is either a `T` or empty. Test it with `if (opt)` or `opt.has_value()`, read it with `*opt`, and use `value_or(x)` for a default. `*opt` on an empty optional is undefined behaviour, so check first; `opt.value()` is checked but would throw, which aborts here. An optional says \"there may be no answer\", but not why. Use it for lookups and parsing where absence is normal.",
      cpp`
#include <iostream>
#include <optional>
#include <string>
std::optional<std::size_t> find_dash(const std::string& s) {
  auto i = s.find('-');
  if (i == std::string::npos) return std::nullopt;
  return i;
}
int main() {
  if (auto i = find_dash("ab-cd")) std::cout << "at " << *i << ' ';
  std::cout << find_dash("abcd").value_or(99) << '\n';
}`,
      { output: 'at 2 99' },
    ),
    explain(
      'std::expected (C++23): a value or an error',
      "`std::expected<T, E>` (C++23, `<expected>`) holds either a `T` or an error of type `E`, so the caller sees why it failed. Return a value normally, or `std::unexpected(err)` for an error. Test with `if (r)`, read `*r` or `r.error()`, or use `value_or`. Calling `value()` on an error would throw, which aborts here. It is the exceptions-free way to carry a reason, and this toolchain's library supports it.",
      cpp`
#include <expected>
#include <iostream>
enum class Err { empty, not_digit };
std::expected<int, Err> digit(char c) {
  if (c == ' ') return std::unexpected(Err::empty);
  if (c < '0' || c > '9') return std::unexpected(Err::not_digit);
  return c - '0';
}
int main() {
  for (char c : {'7', 'x', ' '}) {
    auto r = digit(c);
    if (r) std::cout << *r << ' ';
    else std::cout << 'E' << static_cast<int>(r.error()) << ' ';
  }
  std::cout << '\n';
}`,
      { output: '7 E1 E0' },
    ),
    explain(
      'Choosing, and what style guides say',
      "A broken precondition (the caller's bug): `assert`. Failure that is normal and needs no reason: `optional`. Failure with a reason: `std::expected` or a status code (C APIs, `[[nodiscard]]`). A rare, truly exceptional failure in code that allows exceptions: `throw`. The Google C++ style guide does not use exceptions, for practical reasons about existing code; LLVM's coding standard uses neither exceptions nor RTTI. Other projects use them freely, so you must be able to read both. Code built with `-fno-exceptions` cannot contain `try`, `catch` or `throw`; the library calls `abort` instead.",
      cpp`
#include <cassert>
#include <iostream>
int pick(const int* a, int n, int i) {
  assert(i >= 0 && i < n);
  return a[i];
}
int main() {
  int a[3] = {5, 6, 7};
  std::cout << pick(a, 3, 2) << '\n';
}`,
      { output: '7' },
    ),
    watch('Watch the three outcomes: `7` is a digit, `x` is not (error code 1), and the space is empty (error code 0), so each result either holds a number or says why not. It prints `7 E1 E0`.'),
    gotcha("Do not rely on `*opt` or `r.error()` without checking, and do not use error codes for things the caller can ignore without noticing. Coming from Java or Python: there is no `finally` and no checked exceptions; destructors do the cleanup, and any type can be thrown, though only types derived from `std::exception` should be. In older code you will see `errno`, `-1` returns, `NULL` for failure and `throw()` specifications."),
    recap(
      'An exception unwinds the stack to a matching `catch` (by `const&`, first match wins, `throw;` rethrows); this runner compiles it out.',
      'With exceptions off, `.at()`, `stoi`, a failed `new` and a failed `assert` print a message and stop the program.',
      'Error codes need a check, `optional` says "maybe nothing", `expected` (C++23) also says why.',
      'Google and LLVM style guides avoid exceptions; choose by who can fix the failure.',
    ),
  ],

  // ---------------------------------------------------------------- exception safety
  'cpp-exception-safety': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
struct Rollback {
  bool done = false;
  ~Rollback() { if (!done) std::cout << "undo "; }
};
bool step(bool ok) {
  Rollback r;
  if (!ok) return false;
  r.done = true;
  return true;
}
int main() {
  step(true);
  step(false);
  std::cout << '\n';
}`,
      ['undo', 'undo undo', 'nothing'],
      0,
      'undo',
      "The destructor runs on every way out of `step`. For `step(true)` the flag is set before the exit, so nothing is undone; for `step(false)` the early `return` skips it, so `undo` is printed once.",
    ),
    explain(
      'Three guarantees',
      "Exception safety describes what a function promises when something fails partway. The basic guarantee: no leaks and every object stays valid, but values may have changed. The strong guarantee: the operation either completes or leaves everything exactly as before. The no-throw guarantee: it cannot fail. The usual route to the strong guarantee is to do all the risky work on a copy, then commit with a no-throw step such as `swap`. Here an error return plays the part of a throw.",
      cpp`
#include <iostream>
#include <vector>
bool add_two(std::vector<int>& v, int a, int b) {
  std::vector<int> tmp = v;
  tmp.push_back(a);
  if (b < 0) return false;
  tmp.push_back(b);
  v.swap(tmp);
  return true;
}
int main() {
  std::vector<int> v = {1};
  add_two(v, 2, -1);
  std::cout << v.size() << ' ';
  add_two(v, 2, 3);
  std::cout << v.size() << '\n';
}`,
      { output: '1 3' },
    ),
    explain(
      'RAII as rollback',
      "A guard object can undo a half-finished change: it remembers the old state, and its destructor restores it unless told to commit. Because destructors run on every exit, early returns and, in code that has exceptions, a throw are all covered by one line. This is the strong guarantee without a copy of the whole object, and it is the same pattern as a lock guard or a file closer.",
      cpp`
#include <iostream>
struct Undo {
  int& t; int old; bool ok = false;
  explicit Undo(int& x) : t(x), old(x) {}
  ~Undo() { if (!ok) t = old; }
};
bool set(int& n, int v) {
  Undo u(n);
  n = v;
  if (v > 10) return false;
  u.ok = true;
  return true;
}
int main() {
  int n = 1;
  set(n, 5);
  set(n, 50);
  std::cout << n << '\n';
}`,
      { output: '5' },
    ),
    explain(
      'noexcept',
      "`noexcept` after a function's parameters promises it cannot throw. If an exception escapes such a function the program calls `std::terminate`, and the compiler may unwind less. The `noexcept(expr)` operator asks, at compile time and without running anything, whether an expression is declared non-throwing. Mark small functions that cannot fail, moves and `swap` as `noexcept`: the standard library selects faster paths for them. Do not mark a function `noexcept` if it allocates or calls code that might throw.",
      cpp`
#include <iostream>
int plain(int x) { return x + 1; }
int safe(int x) noexcept { return x + 1; }
int main() {
  std::cout << noexcept(plain(1)) << ' ';
  std::cout << noexcept(safe(1)) << ' ';
  std::cout << noexcept(1 + 2) << ' ';
  std::cout << noexcept(plain(1) + safe(1)) << '\n';
}`,
      { output: '0 1 1 0' },
    ),
    explain(
      'Destructors must not throw',
      "A destructor is implicitly `noexcept`, because it may run while another exception is already unwinding the stack, and a second exception then ends the program with `std::terminate`. A class is destructible without throwing unless you write `noexcept(false)` or a member or base does. So do cleanup that can fail (a flush or a close) in a separate function the caller can check, and let the destructor do the quiet part. The sample asks the compiler through a trait.",
      cpp`
#include <iostream>
#include <type_traits>
struct Quiet { ~Quiet() {} };
struct Loud { ~Loud() noexcept(false) {} };
struct Holder { Loud l; };
int main() {
  std::cout << std::is_nothrow_destructible_v<Quiet>;
  std::cout << std::is_nothrow_destructible_v<Loud>;
  std::cout << std::is_nothrow_destructible_v<Holder> << '\n';
}`,
      { output: '100' },
    ),
    explain(
      'noexcept moves and the strong guarantee',
      "When a `vector` grows it relocates its elements. If a move could throw halfway, the old elements would be damaged and the strong guarantee lost; so in a normal build the vector moves only if the move is `noexcept` (this is `std::move_if_noexcept`) and otherwise copies. The trait `is_nothrow_move_constructible_v` shows what it sees. A class using the rule of zero gets the right answer free; a hand-written move needs the keyword. Exceptions are off here, so the library moves either way.",
      cpp`
#include <iostream>
#include <string>
#include <type_traits>
struct Good { std::string s; };
struct Bad { Bad(Bad&&) {} };
struct Fixed { Fixed(Fixed&&) noexcept {} };
int main() {
  std::cout << std::is_nothrow_move_constructible_v<Good>;
  std::cout << std::is_nothrow_move_constructible_v<Bad>;
  std::cout << std::is_nothrow_move_constructible_v<Fixed> << '\n';
}`,
      { output: '101' },
    ),
    watch('Watch the guard: `set(n, 5)` commits, so `n` stays 5; `set(n, 50)` fails the check, the guard is not committed, and its destructor puts 5 back. It prints `5`.'),
    gotcha("`noexcept` is a promise, not a check: a `noexcept` function that does throw ends the program, so mark only what truly cannot fail. With exceptions disabled, a failed `new` aborts instead of throwing, so the guarantees you write here are about your own error returns. In older code you will see `throw()` specifications, deprecated in C++11 and removed in C++20, and manual `try`/`catch(...) { cleanup; throw; }` instead of RAII."),
    recap(
      'Basic: valid and no leaks. Strong: all or nothing. No-throw: cannot fail.',
      'Strong guarantee recipe: do risky work on a copy or behind a guard, then commit with a no-throw step.',
      '`noexcept` promises no exception escapes; if one does, `std::terminate`. Destructors are implicitly `noexcept`.',
      'Mark moves `noexcept` so containers use them on growth; the rule of zero gives it for free.',
    ),
  ],
};
