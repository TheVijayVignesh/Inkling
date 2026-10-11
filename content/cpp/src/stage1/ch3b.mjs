// C++ Chapter 3, part 2: errors without exceptions, and exception safety (WP-CPP-23). Predict-output keys are filled by the build (src/keys.json).
// The runner compiles with -fno-exceptions: exception reading checks are docs-verified (not run) or compile verdicts.
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

const TERMINATE = 'https://en.cppreference.com/w/cpp/error/terminate';

export default [
  {
    concept: 'cpp-exceptions',
    lesson: {
      mentalModel: 'An exception unwinds the stack to a matching catch (by const&, first match wins, throw; rethrows); this runner compiles exceptions out, so .at(), stoi, a failed new and a failed assert print a message and stop the program. Without exceptions use error codes (check them, [[nodiscard]]), std::optional (maybe nothing) or std::expected (C++23, also says why). Google and LLVM style guides avoid exceptions.',
      snippet: cpp`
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
      gotcha: 'Never read *opt or r.error() without checking first, and do not use error codes for things a caller can ignore unnoticed. Only the exception mechanism is compiled out here; the style and the checks you write are the same in codebases that allow it.',
    },
    questions: [
      po('a', 1, 'A status code is returned and the result goes into a reference. What does this program print?', cpp`
#include <iostream>
#include <string>
enum Status { kOk, kEmpty, kNotDigit };
Status first_digit(const std::string& s, int& out) {
  if (s.empty()) return kEmpty;
  if (s[0] < '0' || s[0] > '9') return kNotDigit;
  out = s[0] - '0';
  return kOk;
}
int main() {
  int d = -1;
  for (const char* t : {"8x", "", "x9"}) {
    Status st = first_digit(t, d);
    std::cout << st << d << ' ';
  }
  std::cout << '\n';
}`, ['`out` is only written on success, so after an error `d` keeps its old value.']),
      po('b', 2, 'The function returns an optional. What does this program print? (`has_value()` prints 1 or 0.)', cpp`
#include <iostream>
#include <optional>
#include <vector>
std::optional<int> first_neg(const std::vector<int>& v) {
  for (int x : v)
    if (x < 0) return x;
  return std::nullopt;
}
int main() {
  std::vector<int> a = {3, -4, 5}, b = {1, 2};
  std::cout << first_neg(a).value_or(0) << ' ';
  std::cout << first_neg(b).value_or(0) << ' ';
  std::cout << first_neg(b).has_value() << '\n';
}`, ['`value_or` supplies the fallback when the optional is empty.']),
      mcq('c', 2, 'This runner compiles with `-fno-exceptions`. What happens when this program is compiled?\n```cpp\n#include <iostream>\nint main() {\n  try {\n    std::cout << "hi\\n";\n  } catch (...) {\n    std::cout << "oops\\n";\n  }\n}\n```', [
        'It does not compile: `try` is not allowed with exceptions disabled',
        'It compiles and prints `hi`',
        'It compiles, and the `catch` block is removed with a warning',
        'It compiles and prints `hi` and then `oops`',
      ], 0, ['Even a `try` block that throws nothing counts as using exceptions.'],
        { checks: [{ code: cpp`
#include <iostream>
int main() {
  try {
    std::cout << "hi\n";
  } catch (...) {
    std::cout << "oops\n";
  }
}`, error: { line: 3, contains: 'exceptions disabled' } }] }),
      mcq('d', 3, 'In a normal build, `v.at(5)` on a three-element vector throws `std::out_of_range`. What happens on this runner, which has exceptions turned off?', [
        'It returns 0',
        'It silently reads whatever follows the vector',
        'It writes an error message and the program stops; output printed before it is kept',
        'It throws, and the program can catch the exception with `catch (...)`',
      ], 2, ['The library cannot throw here, but it still must not continue as if nothing happened.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {1, 2, 3};
  std::cout << "before" << std::endl;
  std::cout << v.at(5) << "after\n";
}`, output: 'before', trap: 'unreachable', stderr: 'out_of_range was thrown in -fno-exceptions mode with message "vector"' }] }),
      po('e', 3, 'The function returns a `std::expected` (C++23). What does this program print?', cpp`
#include <expected>
#include <iostream>
std::expected<int, const char*> ratio(int a, int b) {
  if (b == 0) return std::unexpected("zero divisor");
  return a / b;
}
int main() {
  auto x = ratio(7, 2);
  auto y = ratio(1, 0);
  std::cout << x.value() << ' ' << y.value_or(-1) << ' ';
  if (!y) std::cout << y.error() << '\n';
}`, ['`value_or` gives the fallback for an error; `error()` reads the reason.']),
      mcq('f', 3, 'Reading only (exceptions are off here). In a build that allows them, a `ParseError`, which derives from `std::exception`, is thrown inside the `try` below. Which handler runs?\n```cpp\ntry {\n  parse(text);\n} catch (const std::exception& e) {\n  report(e);\n} catch (const ParseError& e) {\n  fix(e);\n}\n```', [
        'Both handlers run, in order',
        'The second one, because it is the closest match',
        'Neither: the program calls `std::terminate`',
        'The first one: handlers are tried in order of appearance and the first match wins',
      ], 3, ['A derived object matches a handler for its base class.'],
        { docs: 'https://en.cppreference.com/w/cpp/language/catch', claim: 'When an exception is thrown from a try block, the handlers in the sequence are tried in order of appearance to match the exception; a handler for a derived class placed after one for its base class can never be executed.' }),
      mcq('g', 4, 'Your code is built with `-fno-exceptions`. `parse_age(text)` fails often on user input, and the caller wants to tell the user why. Which return type fits best?', [
        '`int`, with `-1` meaning failure',
        '`std::expected<int, ParseError>` (C++23)',
        '`int`, calling `std::abort()` on bad input',
        '`void`, with the reason in a global variable',
      ], 1, ['The failure is common, so aborting is out; and the caller needs the reason, which a bare optional cannot carry.'],
        reason('The lesson table: broken preconditions use assert, common failures without a reason use optional, common failures with a reason use expected (or a status code), and exceptions are compiled out. A -1 sentinel is not visible in the type and a global flag is easy to forget.')),
      fix('h', 4, 'The caller should print the first digit, so the program should print `n=4`. It prints `failed`. Which line is wrong?', cpp`
#include <iostream>
enum Status { ok, bad };
Status parse(const char* s, int& out) {
  if (s[0] < '0' || s[0] > '9') return bad;
  out = s[0] - '0';
  return ok;
}
int main() {
  int n = 0;
  if (parse("42", n)) std::cout << "n=" << n << '\n';
  else std::cout << "failed\n";
}`, [10], ['`ok` is the first enumerator, so its value is 0, which counts as false.'], { line: 10, text: '  if (parse("42", n) == ok) std::cout << "n=" << n << \'\\n\';' }, 'n=4'),
    ],
  },

  {
    concept: 'cpp-exception-safety',
    lesson: {
      mentalModel: 'Basic guarantee: valid and no leaks. Strong: all or nothing. No-throw: cannot fail. The strong-guarantee recipe is to do risky work on a copy or behind a guard and commit with a no-throw step; a guard object restores state in its destructor unless told to commit. noexcept promises that no exception escapes (otherwise std::terminate); destructors are implicitly noexcept, and moves should be noexcept so containers use them.',
      snippet: cpp`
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
      gotcha: 'noexcept is a promise, not a check: a noexcept function that does throw ends the program, so mark only what truly cannot fail. With exceptions off, the guarantees you write cover your own error returns.',
    },
    questions: [
      po('a', 1, 'A guard restores the vector size unless it is told the step finished. What does this program print?', cpp`
#include <iostream>
#include <vector>
struct Batch {
  std::vector<int>& v; std::size_t n; bool ok = false;
  explicit Batch(std::vector<int>& x) : v(x), n(x.size()) {}
  ~Batch() { if (!ok) v.resize(n); }
};
void add(std::vector<int>& v, int x) {
  Batch b(v);
  v.push_back(x);
  if (x < 0) return;
  b.ok = true;
}
int main() {
  std::vector<int> v;
  add(v, 4);
  add(v, -1);
  add(v, 6);
  std::cout << v.size() << ' ' << v[1] << '\n';
}`, ['The call with -1 returns before `ok` is set.']),
      mcq('b', 2, 'A function either completes fully or leaves the program exactly as it was before the call. Which exception-safety guarantee is that?', [
        'The basic guarantee',
        'The no-throw guarantee',
        'No guarantee',
        'The strong guarantee',
      ], 3, ['One guarantee says "nothing changes on failure"; another only says "nothing is leaked or broken".'],
        reason('The lesson defines the basic guarantee (valid, no leaks, values may change), the strong guarantee (completes or leaves everything as before) and the no-throw guarantee (cannot fail).')),
      po('c', 2, 'The `noexcept` operator inspects declarations without running the code. What does this program print?', cpp`
#include <iostream>
void a() {}
void b() noexcept {}
struct S {
  S() noexcept {}
  void m() const {}
};
int main() {
  S s;
  std::cout << noexcept(a()) << noexcept(b()) << noexcept(s.m()) << noexcept(S());
  std::cout << ' ' << noexcept(noexcept(a())) << '\n';
}`, ['Only functions declared `noexcept` count as non-throwing; the `noexcept` operator itself never throws.']),
      mcq('d', 3, 'Why must a destructor not let an exception escape?', [
        'It may run during stack unwinding, and a second exception then makes the program call `std::terminate`',
        'A destructor cannot contain a `try` block',
        'It would make the object impossible to copy',
        'The compiler rejects any `throw` in a function with no return type',
      ], 0, ['Think about what is already happening when a destructor runs during unwinding.'],
        { docs: TERMINATE, claim: 'std::terminate is called when a function directly invoked by the exception handling mechanism while handling an exception that has not yet been caught exits via an exception, for example a destructor of some local object.' }),
      sa('e', 3, 'An exception tries to leave a function declared `noexcept`. Which standard function does the program call? (Give its name with the `std::` prefix.)', ['std::terminate', 'terminate', 'std::terminate()', 'terminate()'], ['It ends the program, by default through `std::abort`.'],
        { docs: TERMINATE, claim: 'std::terminate is called when a noexcept specification is violated.' }),
      fix('f', 4, 'The guard must keep the new value when the check passes, so the program should print `11`. It prints `1`. Which line is wrong?', cpp`
#include <iostream>
struct Restore {
  int& t; int old; bool done = false;
  explicit Restore(int& x) : t(x), old(x) {}
  ~Restore() { if (!done) t = old; }
};
bool bump(int& n) {
  Restore r(n);
  n += 10;
  if (n > 100) return false;
  return true;
}
int main() {
  int n = 1;
  bump(n);
  std::cout << n << '\n';
}`, [11], ['The success path never tells the guard it may keep the change.'], { line: 11, text: '  r.done = true; return true;' }, '11'),
      mcq('g', 4, 'Reading only (exceptions are off here). `ParseError` derives from `std::runtime_error`. In a build that allows exceptions, what does the `throw;` at the end of this handler do?\n```cpp\nvoid load() {\n  try {\n    parse();\n  } catch (const ParseError& e) {\n    log(e.what());\n    throw;\n  }\n}\n```', [
        'It throws a copy of `e`, sliced to `std::runtime_error`',
        'It rethrows the same exception object, still a `ParseError`, to the caller of `load`',
        'It ends the exception, because the handler already dealt with it',
        'It calls `std::terminate`, because a handler cannot throw',
      ], 1, ['The lesson says a bare `throw;` rethrows. Does it create a new object?'],
        { docs: 'https://en.cppreference.com/w/cpp/language/throw', claim: 'When rethrowing with throw; the exception is reactivated with the existing exception object (no new exception object is created), which avoids object slicing.' }),
      mcq('h', 4, 'In a normal build with exceptions on, a `std::vector<B>` grows past its capacity. `B` has a copy constructor and a move constructor that is not marked `noexcept`. How are the old elements moved into the new block?', [
        'With the move constructor, because moving is always cheaper',
        'With the copy constructor, so that a throw part way can leave the old block intact',
        'With neither: the vector hands over its block without touching the elements',
        'The program does not compile unless the move constructor is `noexcept`',
      ], 1, ['The strong guarantee needs the old elements to stay usable if something throws.'],
        { docs: 'https://en.cppreference.com/w/cpp/utility/move_if_noexcept', claim: 'std::move_if_noexcept obtains an rvalue reference to its argument if its move constructor does not throw exceptions or if there is no copy constructor, otherwise it obtains an lvalue reference; std::vector::resize uses it to keep the strong exception guarantee.' }),
    ],
  },
];
