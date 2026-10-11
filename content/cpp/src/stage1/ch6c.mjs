// C++ Chapter 6, part 3: concurrency (reading) and the modern features (WP-CPP-456). Predict-output keys are filled by the build.
// Thread, memory-order and module claims are docs-verified (not run): the runner has no threads and no module build step.
import { cpp, po, mcq, sa, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-concurrency',
    lesson: {
      mentalModel: 'A data race (conflicting unsynchronised accesses, one a write) is undefined behaviour; use a mutex or an atomic. Hold locks with RAII guards (lock_guard, scoped_lock), keep them short, and lock several mutexes together to avoid deadlock. condition_variable::wait takes a lock and a predicate because wakeups can be spurious. seq_cst is the default order; release/acquire publishes data; relaxed gives atomicity only. Reading-level: the runner has no threads, but single-threaded atomics and a user-written lock guard run.',
      snippet: cpp`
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
      gotcha: 'A program can pass every test and still contain a data race, because the fault depends on timing. The runner cannot run threads: use ThreadSanitizer in your own builds.',
    },
    questions: [
      mcq('a', 2, 'Which situation is a data race?', [
        'Two threads read the same `int` and neither writes it',
        'Two threads increment the same `std::atomic<int>`',
        'One thread writes a plain `int` while another reads it, with no mutex or other ordering between them',
        'One thread writes an `int` and then `join`s before the main thread reads it',
      ], 2, ['A race needs conflicting accesses, at least one a write, and no happens-before relation.'],
        { docs: 'https://en.cppreference.com/w/cpp/language/multithread', claim: 'Two conflicting evaluations have a data race unless both are on the same thread, both are atomic operations, or one happens-before the other; if a data race occurs, the behavior of the program is undefined.' }),
      mcq('b', 2, 'Why does `condition_variable::wait` take a predicate (`cv.wait(lk, [] { return ready; })`)?', [
        'Because waiting can end without a notification, so the condition must be re-checked in a loop',
        'Because `notify_one` can only be called once',
        'Because the mutex would not unlock otherwise',
        'Because the predicate runs on another thread',
      ], 0, ['The lesson says why the predicate form re-checks the condition in a loop.'],
        { docs: 'https://en.cppreference.com/w/cpp/thread/condition_variable/wait', claim: 'wait may unblock spuriously; the predicate overload is equivalent to while (!pred()) wait(lock) and may be used to ignore spurious awakenings while waiting for a specific condition to become true.' }),
      mcq('c', 3, 'After a failed `x.compare_exchange_strong(expected, desired)`, what holds?', [
        '`x` is set to `desired` anyway',
        '`expected` now holds the value `x` actually had, and `x` is unchanged',
        'The program is terminated',
        '`expected` is unchanged, and the call is simply retried by the library',
      ], 1, ['The guess step of this lesson ran such a call.'],
        { checks: [{ code: cpp`
#include <atomic>
#include <iostream>
int main() {
  std::atomic<int> x{20};
  int e = 3;
  bool ok = x.compare_exchange_strong(e, 4);
  std::cout << ok << ' ' << e << ' ' << x << '\n';
}`, output: '0 20 20' }] }),
      mcq('d', 3, 'Which statement about C++ memory orders is correct?', [
        '`memory_order_relaxed` guarantees atomicity but no ordering of other reads and writes',
        '`memory_order_seq_cst` is the weakest order and must be requested explicitly',
        '`memory_order_release` applies to loads, and `acquire` to stores',
        '`volatile` gives the same guarantees as `memory_order_acquire`',
      ], 0, ['`seq_cst` is the default, and it is the strongest.'],
        { docs: 'https://en.cppreference.com/w/cpp/atomic/memory_order', claim: 'memory_order_relaxed: there are no synchronization or ordering constraints imposed on other reads or writes, only this operation\'s atomicity is guaranteed; the default behavior of all atomic operations is sequentially consistent ordering.' }),
      sa('e', 3, 'Which C++17 class template locks several mutexes at once with a deadlock-avoidance algorithm and releases them at the end of the scope? (Give the name with `std::`.)', ['std::scoped_lock', 'scoped_lock'], ['It replaces calling `std::lock` and wrapping each mutex in a `lock_guard`.'],
        { docs: 'https://en.cppreference.com/w/cpp/thread/scoped_lock', claim: 'If several mutexes are given, the deadlock avoidance algorithm is used as if by std::lock; when control leaves the scope in which the scoped_lock was created, the mutexes are released.' }),
    ],
  },

  {
    concept: 'cpp-modern',
    lesson: {
      mentalModel: 'A coroutine suspends and resumes around a promise type you write, needs its handle destroyed, and should take parameters by value. Modules export declarations as a compiled interface that is imported, not pasted, and build systems must order them. C++23 adds deducing this, static operator(), multidimensional operator[], auto(x), std::expected with and_then/transform/or_else, and print; this libc++ has no std::generator. Ask the compiler with __cplusplus, __has_include and feature-test macros instead of guessing.',
      snippet: cpp`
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
      gotcha: 'A coroutine handle used after destroy, or a reference parameter whose object dies before the coroutine resumes, is undefined behaviour. Modules need build-system support, so check the toolchain first.',
    },
    questions: [
      po('a', 1, 'A different coroutine uses the same wrapper idea. What does this program print?', cpp`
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
};
Gen squares(int n) { for (int i = 1; i <= n; ++i) co_yield i * i; }
int main() { Gen g = squares(3); while (!g.h.done()) { g.h.resume(); if (!g.h.done()) std::cout << g.h.promise().cur << ' '; } }`, ['After the last `co_yield`, one more resume finishes the coroutine without yielding.']),
      po('b', 2, 'Errors travel through a chain of steps. What does this program print?', cpp`
#include <expected>
#include <iostream>
#include <string>
std::expected<int, std::string> half(int v) {
  if (v % 2) return std::unexpected("odd");
  return v / 2;
}
int main() {
  auto a = half(8).and_then(half).and_then(half);
  auto b = half(6).and_then(half);
  std::cout << a.value() << ' ' << b.error() << ' ' << half(5).value_or(-1) << '\n';
}`, ['`and_then` runs the next step only while there is a value.']),
      mcq('c', 2, 'How can a source file find out at compile time whether the standard library offers `<generator>`?', [
        '`#ifdef GENERATOR`',
        '`#if __has_include(<generator>)`',
        '`try { #include <generator> }`',
        '`if constexpr (std::generator_available)`',
      ], 1, ['It is a preprocessor operator in the standard since C++17.'],
        { checks: [{ code: cpp`
#if __has_include(<generator>)
#define HAVE 1
#else
#define HAVE 0
#endif
#include <iostream>
int main() { std::cout << HAVE << '\n'; }`, output: '0' }], reasoning: '__has_include (C++17) is the standard preprocessor test for a header; the run shows this runner\'s libc++ has no <generator>. The other three forms do not exist in C++.' }),
      mcq('d', 3, 'What is the main difference between `import greet;` and `#include "greet.h"`?', [
        'Nothing: `import` is spelled differently but pastes the same text',
        'The module\'s exported declarations are imported from a compiled interface instead of being pasted into the file, and macros defined before the import do not affect it',
        '`import` can only bring in standard library headers',
        'A module can be imported only once per program, across all files',
      ], 1, ['Think about what the preprocessor does with an `#include`.'],
        { docs: 'https://en.cppreference.com/w/cpp/language/modules', claim: 'All declarations and definitions exported in the module interface units of the given named module will be available in the translation unit using the import declaration; unlike #include, preprocessing macros already defined at the point of the import declaration will not affect the processing of the header.' }),
      sa('e', 3, 'Which coroutine keyword suspends the coroutine and hands a value to the caller? (Give the keyword.)', ['co_yield', 'co_yield expr', '`co_yield`'], ['It is used in the sample generator of this lesson.'],
        reason('cppreference coroutines: co_yield suspends execution returning a value; it is equivalent to co_await promise.yield_value(expr). The lesson\'s generator runs on it.')),
      po('f', 4, 'Three C++23 features: a `static operator()`, a two-index subscript and an explicit object parameter. What does this program print?', cpp`
#include <iostream>
struct Mul { static int operator()(int a, int b) { return a * b; } };
struct Grid {
  int d[6];
  int& operator[](int r, int c) { return d[r * 3 + c]; }
};
struct Box {
  int w;
  int twice(this const Box& self) { return self.w * 2; }
};
int main() {
  Grid g{};
  g[1, 2] = 5;
  Box b{4};
  std::cout << Mul::operator()(3, 4) << ' ' << g.d[5] << ' ' << b.twice() << ' ' << auto(7) + 1 << '\n';
}`, ['`g[1, 2]` means row 1, column 2, which is slot 5; `auto(7)` is a copy of 7.']),
    ],
  },
];
