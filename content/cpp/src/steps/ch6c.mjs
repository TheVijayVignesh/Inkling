// C++ Chapter 6, part 3: concurrency (reading, the runner has no threads) and the modern features (WP-CPP-456).
// Thread and module samples are shown but not run: they carry verify { engine: 'docs', docs, claim } and are listed in UNVERIFIED.json.
import { cpp, guess, explain, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

const DATARACE = 'https://en.cppreference.com/w/cpp/language/multithread';
const docs = (url, claim) => ({ engine: 'docs', docs: url, claim });

export const sources = {
  'cpp-concurrency': [
    cppref('cpp/language/multithread', 'Multi-threaded executions and data races'),
    cppref('cpp/atomic/memory_order', 'std::memory_order'),
    cppref('cpp/thread/condition_variable/wait', 'std::condition_variable::wait'),
    cppref('cpp/thread/scoped_lock', 'std::scoped_lock'),
  ],
  'cpp-modern': [
    cppref('cpp/language/coroutines', 'Coroutines (C++20)'),
    cppref('cpp/language/modules', 'Modules (C++20)'),
    link('libc++: C++23 implementation status', 'https://libcxx.llvm.org/Status/Cxx23.html'),
    cppref('cpp/compiler_support/23', 'C++23 compiler support'),
  ],
};

export default {
  // ---------------------------------------------------------------- concurrency
  'cpp-concurrency': [
    guess(
      'What does this single-threaded program print?',
      cpp`
#include <atomic>
#include <iostream>
int main() {
  std::atomic<int> x{5};
  int expected = 5;
  bool ok = x.compare_exchange_strong(expected, 9);
  int wrong = 7;
  bool ok2 = x.compare_exchange_strong(wrong, 1);
  std::cout << ok << x << ok2 << wrong << '\n';
}`,
      ['1901', '1909', '1907'],
      1,
      '1909',
      '`compare_exchange_strong(expected, desired)` stores `desired` only if the value equals `expected`. The first call succeeds (5 becomes 9). The second fails because `x` is 9, not 7, so `x` is unchanged and `wrong` is overwritten with the current value, 9.',
    ),
    explain(
      'A data race is undefined behaviour',
      "Two accesses to the same memory location conflict if at least one writes. If they are on different threads and neither is atomic nor ordered before the other (by a mutex, `join`, an atomic with the right order), the program has a data race, and the whole program's behaviour is undefined, not just the counter's value. The example is not run here, because the runner has no threads. Fix it with a `std::mutex` or by making `counter` a `std::atomic<int>`.",
      cpp`
#include <thread>
int counter = 0;
int main() {
  std::thread a([] { for (int i = 0; i < 1000; ++i) ++counter; });
  std::thread b([] { for (int i = 0; i < 1000; ++i) ++counter; });
  a.join();
  b.join();   // data race on counter: undefined behaviour
}`,
      docs(DATARACE, 'If a data race occurs, the behavior of the program is undefined; two conflicting evaluations on different threads form a data race unless both are atomic operations or one happens-before the other.'),
    ),
    explain(
      'RAII for locks',
      "A lock that is released by hand is released too late when an early `return` or exception skips the line. The guard class below locks in its constructor and unlocks in its destructor; `std::lock_guard` and `std::scoped_lock` are the standard versions. It runs here because one thread can lock an uncontended mutex. Always name the guard: `std::scoped_lock(m);` is read as a declaration of a variable called `m`, so it fails to compile or locks nothing, and `std::scoped_lock{m};` is a temporary that unlocks at once.",
      cpp`
#include <iostream>
#include <mutex>
struct Guard {
  explicit Guard(std::mutex& m) : m_(m) { m_.lock(); std::cout << "lock "; }
  ~Guard() { m_.unlock(); std::cout << "unlock "; }
  std::mutex& m_;
};
int main() {
  std::mutex m;
  { Guard g(m); std::cout << "work "; }
  { std::lock_guard<std::mutex> g(m); std::cout << "again "; }
  bool free = m.try_lock();
  m.unlock();
  std::cout << free << '\n';
}`,
      { output: 'lock work unlock again 1' },
    ),
    explain(
      'Threads, jthread and futures',
      "`std::thread` starts a thread running a callable; it must be `join`ed (or detached) before it is destroyed, otherwise `std::terminate` is called. C++20 `std::jthread` joins in its destructor and supports cooperative stopping with `std::stop_token`. `std::async` runs a function and returns a `std::future` whose `get()` waits for the result. Arguments are copied into the thread unless wrapped in `std::ref`. Not run here: the runner has no `<thread>` support at run time.",
      cpp`
#include <future>
#include <iostream>
#include <thread>
int square(int x) { return x * x; }
int main() {
  std::jthread t([] { std::cout << "in thread\n"; });
  std::future<int> f = std::async(std::launch::async, square, 6);
  std::cout << f.get() << '\n';
}`,
      docs('https://en.cppreference.com/w/cpp/thread/jthread', 'std::jthread has the same general behavior as std::thread, except that jthread automatically rejoins on destruction, and can be cancelled/stopped in certain situations.'),
    ),
    explain(
      'condition_variable, scoped_lock and deadlock',
      "A `condition_variable` lets a thread sleep until another says a condition holds. `wait` must be given a `unique_lock` on the mutex and a predicate: waiting can end spuriously, and the predicate form re-checks the condition in a loop. Two threads that lock the same two mutexes in opposite orders can deadlock; `std::scoped_lock lk(a, b);` locks several mutexes with a deadlock-avoidance algorithm. Keep locks short: never call unknown code while holding one. Not run here.",
      cpp`
#include <condition_variable>
#include <mutex>
std::mutex m;
std::condition_variable cv;
bool ready = false;
void waiter() {
  std::unique_lock<std::mutex> lk(m);
  cv.wait(lk, [] { return ready; });
}
void signaler() {
  { std::lock_guard<std::mutex> lk(m); ready = true; }
  cv.notify_one();
}`,
      docs('https://en.cppreference.com/w/cpp/thread/condition_variable/wait', 'wait with a predicate is equivalent to while (!pred()) wait(lock), and may be used to ignore spurious awakenings while waiting for a specific condition to become true; the lock must be locked by the calling thread.'),
    ),
    explain(
      'Atomics you can run',
      "`std::atomic<T>` makes single operations indivisible: `load`, `store`, `exchange`, `fetch_add`, and `compare_exchange` (compare with an expected value and swap if equal). A retry loop on `compare_exchange_weak` is the building block of lock-free code; on failure it refreshes `expected`. Every operation takes an optional memory order and defaults to `seq_cst`. The sample runs on one thread, so it shows the operations, not the concurrency.",
      cpp`
#include <atomic>
#include <iostream>
int main() {
  std::atomic<int> n{0};
  int expected = n.load();
  while (!n.compare_exchange_weak(expected, expected + 5)) {}
  n.fetch_add(2, std::memory_order_relaxed);
  n.store(n.load(std::memory_order_acquire) * 2, std::memory_order_release);
  std::cout << n << ' ' << n.exchange(1) << ' ' << n << '\n';
}`,
      { output: '14 14 1' },
    ),
    explain(
      'The memory model in one page',
      "A write on one thread is guaranteed visible to another only through a happens-before relationship. `seq_cst` (the default) adds a single global order. `release` on a store paired with `acquire` on a load that reads it makes everything before the store visible after the load: publish data, then set a flag. `relaxed` gives atomicity only. A plain `bool` flag is a data race; so is double-checked locking without acquire/release. Other traps: ABA in lock-free stacks, false sharing of cache lines, and `volatile`, which is not a synchronisation tool.",
      undefined,
      undefined,
    ),
    watch('Watch the compare-exchange: the first call finds 5, as expected, and stores 9. The second expects 7 but sees 9, so it stores nothing and copies 9 into `wrong`. It prints `1909`.'),
    gotcha("A program can pass every test and still have a data race: the fault depends on timing. The runner cannot run threads, so use ThreadSanitizer in your own builds. Coming from Java or Python: there is no global lock, and `volatile` does not help. In older code you will see `pthread_mutex_t`, `volatile` flags and `boost::thread`; `std::mutex`, `std::atomic` and `std::jthread` replace them."),
    recap(
      'A data race (conflicting unsynchronised accesses, one a write) is undefined behaviour; use a mutex or an atomic.',
      'Hold locks with RAII guards (`lock_guard`, `scoped_lock`), keep them short, and lock several mutexes together.',
      '`condition_variable::wait` takes a lock and a predicate because wakeups can be spurious.',
      '`seq_cst` is the default; acquire/release publishes data; relaxed gives atomicity only.',
    ),
  ],

  // ---------------------------------------------------------------- modern
  'cpp-modern': [
    guess(
      'What does this program print?',
      cpp`
#include <coroutine>
#include <iostream>
struct Gen {
  struct promise_type {
    int cur;
    Gen get_return_object() { return Gen{std::coroutine_handle<promise_type>::from_promise(*this)}; }
    std::suspend_always initial_suspend() { return {}; }
    std::suspend_always final_suspend() noexcept { return {}; }
    std::suspend_always yield_value(int v) { cur = v; return {}; }
    void return_void() {}
    void unhandled_exception() {}
  };
  std::coroutine_handle<promise_type> h;
  ~Gen() { h.destroy(); }
  bool next() { h.resume(); return !h.done(); }
};
Gen count(int n) { for (int i = 1; i <= n; ++i) co_yield i; }
int main() { Gen g = count(3); while (g.next()) std::cout << g.h.promise().cur << ' '; }`,
      ['1 2 3', '0 1 2', 'Nothing: the coroutine never starts'],
      0,
      '1 2 3',
      'The function `count` is a coroutine: each `co_yield i` suspends it and gives `i` to the caller. `next()` resumes it and reports whether it has finished; the loop reads each yielded value.',
    ),
    explain(
      'Coroutines: suspend and resume',
      "A function that uses `co_await`, `co_yield` or `co_return` is a coroutine (C++20). It can suspend, hand control back, and be resumed later, with its locals kept in a heap-allocated frame. The compiler builds it around a `promise_type` you write: `get_return_object`, `initial_suspend`, `final_suspend`, and `return_void` or `return_value`. `co_await x` calls the awaiter's `await_ready`, `await_suspend`, `await_resume`. Below `initial_suspend` is `suspend_never`, so the body runs to the first `co_await`.",
      cpp`
#include <coroutine>
#include <iostream>
struct Co {
  struct promise_type {
    Co get_return_object() { return Co{std::coroutine_handle<promise_type>::from_promise(*this)}; }
    std::suspend_never initial_suspend() { return {}; }
    std::suspend_always final_suspend() noexcept { return {}; }
    void return_void() {}
    void unhandled_exception() {}
  };
  std::coroutine_handle<promise_type> h;
  ~Co() { h.destroy(); }
};
Co steps() { std::cout << "a "; co_await std::suspend_always{}; std::cout << "b "; co_await std::suspend_always{}; std::cout << "c "; }
int main() { Co c = steps(); std::cout << "| "; c.h.resume(); std::cout << "| "; c.h.resume(); }`,
      { output: 'a | b | c' },
    ),
    explain(
      'Coroutine lifetime, and std::generator',
      "A coroutine parameter taken by reference stays a reference: if the caller's object dies before the coroutine resumes, the coroutine reads a dangling reference, so take parameters by value. The frame is freed when you call `destroy` on the handle (above, the wrapper's destructor). The standard library gives you `<coroutine>` but no task or scheduler type. C++23 adds `std::generator`, which would replace the hand-written `Gen`; the runner's libc++ does not ship it, which the last part of this lesson tests with `__has_include`.",
      undefined,
      undefined,
    ),
    explain(
      'Modules (reading)',
      "A module (C++20) replaces a header with a compiled interface. `export module greet;` starts one, `export` marks what importers may see, and `import greet;` brings it in. Unlike `#include`, nothing is pasted: macros from the importer do not change the module and its private names stay hidden, and `import std;` (C++23) imports the whole standard library. The compiler first builds the module interface into a binary file, so a build system must compile providers before importers; CMake scans sources for this. Not run here.",
      cpp`
// greet.cppm
export module greet;
export int twice(int x) { return 2 * x; }

// main.cpp
import greet;
int main() { return twice(21); }`,
      docs('https://en.cppreference.com/w/cpp/language/modules', 'Module units whose declaration has the keyword export are module interface units; all declarations and definitions exported in the module interface units of the given named module will be available in the translation unit using the import declaration.'),
    ),
    explain(
      'C++23 language features (clang 18)',
      "The sample uses five C++23 features the runner's clang supports: `static operator()` (clang 16), a multidimensional subscript `g[1, 1]` (clang 15), `auto(x)` which copies a value (clang 15), `std::to_underlying` for an enum (libc++ 13) and an explicit object parameter, \"deducing this\" (clang 18), where `this const Shape& self` names the object and replaces the hidden `this` pointer. `if consteval` (clang 14) was in the constexpr lesson. Each feature has a feature-test macro such as `__cpp_explicit_this_parameter`.",
      cpp`
#include <iostream>
#include <utility>
struct Adder { static int operator()(int a, int b) { return a + b; } };
struct Grid {
  int d[4];
  int& operator[](int r, int c) { return d[r * 2 + c]; }
};
enum class Color : unsigned char { Red = 3 };
struct Shape {
  int w;
  int area(this const Shape& self) { return self.w * self.w; }
};
int main() {
  Grid g{};
  g[1, 1] = 7;
  std::cout << Adder::operator()(1, 2) << g.d[3] << int(std::to_underlying(Color::Red)) << Shape{4}.area() << auto(5) << '\n';
}`,
      { output: '373165' },
    ),
    explain(
      'expected and the monadic operations',
      "`std::expected<T, E>` (C++23, libc++ 16) holds a value or an error. Its chain operations run a step only when there is a value: `and_then(f)` calls `f`, which itself returns an `expected`; `transform(f)` wraps a plain result. An error skips every step and arrives unchanged at the end, where `or_else` can handle it or `value_or` can replace it. `std::optional` has the same operations in C++23. `std::error_code` pairs a number with a category, for APIs that cannot use exceptions, and compares with `std::errc` values.",
      cpp`
#include <expected>
#include <iostream>
#include <string>
#include <system_error>
std::expected<int, std::string> half(int v) {
  if (v % 2) return std::unexpected("odd");
  return v / 2;
}
int main() {
  auto a = half(8).and_then(half).transform([](int v) { return v * 10; });
  auto b = half(6).and_then(half).or_else([](std::string e) -> std::expected<int, std::string> { return std::unexpected(e + "!"); });
  std::error_code ec = std::make_error_code(std::errc::invalid_argument);
  std::cout << a.value() << ' ' << b.error() << ' ' << half(7).value_or(-1) << ' ' << (ec == std::errc::invalid_argument) << '\n';
}`,
      { output: '20 odd! -1 1' },
    ),
    explain(
      'Feature-test macros and what the runner has',
      "Do not guess which feature a compiler has: ask. `__cplusplus` names the standard (202302 for C++23). `__has_include(<generator>)` tests for a header. `<version>` defines library macros such as `__cpp_lib_expected`, and the compiler defines language ones such as `__cpp_explicit_this_parameter`. libc++ completed `expected` in version 16, then `ranges::to` 17, `mdspan` 18, `flat_map` 20, `views::zip` 22 and `enumerate` 23, and C++23 printing arrived in 18; its status page lists no version for `generator` or `stacktrace`.",
      cpp`
#if __has_include(<generator>)
#define HAVE_GEN 1
#else
#define HAVE_GEN 0
#endif
#include <iostream>
#include <version>
int main() {
  std::cout << HAVE_GEN << ' ' << __cplusplus << ' ' << __cpp_lib_expected << ' ';
  std::cout << __cpp_explicit_this_parameter << '\n';
}`,
      { output: '0 202302 202211 202110' },
    ),
    watch('Watch the generator: `count(3)` does not run when called; it runs a step each time `next()` resumes it, handing out 1, then 2, then 3, and the last resume finishes it. It prints `1 2 3`.'),
    gotcha("Coroutines have sharp edges: a handle used after `destroy` and a reference parameter that dies first are the usual bugs. Modules need build-system support and toolchain support varies, so check before you rely on `import std;`. C++26 (static reflection, contracts, `std::execution`) is not taught. In older code you will see callback chains and hand-written state machines where a coroutine now reads like straight code."),
    recap(
      'A coroutine suspends and resumes around a promise type you write; it needs a handle to destroy and by-value parameters.',
      'Modules export declarations as a compiled interface and are imported, not pasted; build systems must order them.',
      'C++23 adds deducing this, `static operator()`, multidimensional `operator[]`, `auto(x)`, `std::expected` and `print`; libc++ has no `generator` here.',
      'Ask the compiler with `__cplusplus`, `__has_include` and feature-test macros instead of guessing.',
    ),
  ],
};
