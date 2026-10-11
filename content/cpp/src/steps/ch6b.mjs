// C++ Chapter 6, part 2: the object model and memory/optimiser (WP-CPP-456). cpp-memory-optimizer is the only C++ lesson that
// compiles an example with -O2 (verify.flags), to show that optimisation does not change what a defined program prints.
import { cpp, guess, explain, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-object-model': [
    cppref('cpp/language/value_category', 'Value categories'),
    cppref('cpp/language/copy_elision', 'Copy elision'),
    cppref('cpp/utility/forward', 'std::forward (and reference collapsing)'),
    cppref('cpp/memory/construct_at', 'std::construct_at'),
  ],
  'cpp-memory-optimizer': [
    cppref('cpp/language/object', 'Objects (alignment, padding, layout)'),
    cppref('cpp/numeric/bit_cast', 'std::bit_cast'),
    cppref('cpp/language/ub', 'Undefined behavior (optimisations)'),
    cppref('cpp/memory/monotonic_buffer_resource', 'std::pmr::monotonic_buffer_resource'),
  ],
};

export default {
  // ---------------------------------------------------------------- object model
  'cpp-object-model': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <utility>
void f(int&) { std::cout << "L "; }
void f(const int&) { std::cout << "C "; }
void f(int&&) { std::cout << "R "; }
int main() {
  int a = 1;
  const int b = 2;
  int&& r = 4;
  f(a);
  f(b);
  f(3);
  f(std::move(a));
  f(r);
  std::cout << '\n';
}`,
      ['L C R R L', 'L C R R R', 'L L R R R'],
      0,
      'L C R R L',
      'The variable `a` is an lvalue (`L`); `b` is a `const` lvalue (`C`); `3` and `std::move(a)` are rvalues (`R`). The last one is the trap: `r` has type `int&&`, but a name is an lvalue, so `f(r)` picks `L`.',
    ),
    explain(
      'Value categories',
      "Every expression has a type and a value category. An lvalue has an identity and cannot be moved from implicitly: a name, `*p`, `a[i]`, `++x`. A prvalue is a pure value: a literal, `a + b`, a call returning by value. An xvalue is an expiring object: `std::move(x)`. Glvalue means lvalue or xvalue; rvalue means prvalue or xvalue. `decltype(expr)` reports `T` for a prvalue, `T&` for an lvalue and `T&&` for an xvalue. A named rvalue reference is itself an lvalue.",
      cpp`
#include <iostream>
#include <type_traits>
#include <utility>
int main() {
  int x = 0;
  int&& r = 1;
  std::cout << std::is_same_v<decltype(x + 1), int>;
  std::cout << std::is_same_v<decltype((x)), int&>;
  std::cout << std::is_same_v<decltype(std::move(x)), int&&>;
  std::cout << std::is_same_v<decltype((r)), int&> << '\n';
}`,
      { output: '1111' },
    ),
    explain(
      'Reference collapsing and perfect forwarding',
      "In a template, `T&&` with a deduced `T` is a forwarding reference. When `T` is itself a reference, the references collapse: `T& &&` becomes `T&`, and only `&& &&` stays `&&`. A pack of forwarding references passes any arguments on unchanged: `std::forward<A>(a)...`. This is how `make_unique` and `emplace_back` work. Trap: a constructor `template <class T> Widget(T&&)` beats the copy constructor for a non-`const` lvalue, so it \"hijacks\" copies unless you constrain it. C++23 adds `std::forward_like`.",
      cpp`
#include <iostream>
#include <memory>
#include <string>
#include <utility>
struct P {
  std::string s;
  int n;
  P(std::string x, int y) : s(std::move(x)), n(y) {}
};
template <class T, class... A>
std::unique_ptr<T> make(A&&... a) { return std::unique_ptr<T>(new T(std::forward<A>(a)...)); }
int main() {
  std::string name = "ann";
  auto p = make<P>(name, 3);
  auto q = make<P>("bo", 4);
  std::cout << p->s << p->n << ' ' << q->s << q->n << ' ' << name << '\n';
}`,
      { output: 'ann3 bo4 ann' },
    ),
    explain(
      'Copy elision and what return does',
      "Since C++17 initialising an object from a prvalue constructs it directly in its final place: no copy or move is needed or even allowed to run, so a type that cannot be copied or moved can still be returned by value. Returning a named local (NRVO) may be elided but need not be, so a trace of it depends on the compiler. `return std::move(local);` is worse: it is no longer a plain name, so elision is blocked and a move is forced (Clang warns: `-Wpessimizing-move`). Just write `return local;`.",
      cpp`
#include <iostream>
struct T {
  T(int) { std::cout << "c "; }
  T(const T&) { std::cout << "cp "; }
  T(T&&) { std::cout << "mv "; }
  ~T() { std::cout << "d "; }
};
T make() { return T(1); }
int main() {
  T a = make();
  T b = T(T(2));
  std::cout << "| ";
}`,
      { output: 'c c | d d' },
    ),
    explain(
      'Inside a move',
      "A move constructor steals the resources and resets the source: copy the pointer, set the old one to null. The moved-from object stays valid but unspecified, so only destroy it or assign to it. Moves should be `noexcept`, because containers rely on that to relocate elements. A conditional specification, `noexcept(cond)`, follows the members' traits. Self-move assignment must leave the object valid. A move is not cheaper for `std::array`, plain structs, or short strings that live inside the object (small string optimisation).",
      cpp`
#include <iostream>
#include <string>
#include <type_traits>
#include <utility>
template <class T>
void swap2(T& a, T& b) noexcept(std::is_nothrow_move_constructible_v<T> && std::is_nothrow_move_assignable_v<T>) {
  T t = std::move(a); a = std::move(b); b = std::move(t);
}
struct Risky { Risky() = default; Risky(Risky&&) noexcept(false) {} };
int main() {
  int i = 1, j = 2;
  std::string s = "a", t = "b";
  Risky r1, r2;
  swap2(i, j); swap2(s, t);
  std::cout << noexcept(swap2(i, j)) << noexcept(swap2(s, t)) << noexcept(swap2(r1, r2)) << ' ' << i << s << '\n';
}`,
      { output: '110 2b' },
    ),
    explain(
      'Object lifetime and placement new',
      "An object's lifetime begins when its initialisation completes and ends when its destructor starts. Static, thread, automatic and dynamic are the four storage durations. `malloc` gives storage but creates no object (for most types); `new` does both. Placement new builds an object in storage you provide, and you must call the destructor yourself (`std::destroy_at`). C++20 `std::construct_at` is the checked spelling. `std::launder` returns a usable pointer when the old one cannot be reused: a base-class subobject was replaced, or you only hold a pointer to the bytes the object was built in (`const` members no longer need it since C++20). `new[]` needs `delete[]`.",
      cpp`
#include <iostream>
#include <memory>
#include <new>
#include <string>
int main() {
  alignas(std::string) unsigned char buf[sizeof(std::string)];
  std::string* p = ::new (buf) std::string("hello");
  std::cout << *p << p->size() << '\n';
  std::destroy_at(p);
}`,
      { output: 'hello5' },
    ),
    watch('Watch the overloads: `a` binds the plain lvalue overload, `b` the `const` one, `3` and `std::move(a)` the rvalue one, and the named reference `r` the lvalue overload again. It prints `L C R R L`.'),
    gotcha("`std::move` moves nothing: it is a cast to an rvalue reference. `return std::move(x);` blocks elision. A named `T&&` parameter is an lvalue, so forward it with `std::forward` or move it explicitly. Using a moved-from object other than to assign or destroy it is a logic bug even though the call is legal. In older code you will see `auto_ptr` (copying moved), returning large objects through out-parameters, and `std::swap` tricks that moves replaced."),
    recap(
      'Value categories: lvalue (named), prvalue (pure value), xvalue (`std::move(x)`); a named `T&&` is an lvalue.',
      'Reference collapsing and `std::forward<T>(x)` pass arguments on unchanged; unconstrained `T&&` constructors hijack copies.',
      'Guaranteed elision builds prvalues in place; NRVO is permitted, not required; `return std::move(x)` blocks it.',
      'A move steals and resets; keep it `noexcept`. Placement new builds in your storage and needs an explicit `destroy_at`.',
    ),
  ],

  // ---------------------------------------------------------------- memory and the optimiser
  'cpp-memory-optimizer': [
    guess(
      'What does this program print? (Sizes are for this runner, 32-bit WebAssembly; common 64-bit platforms agree here.)',
      cpp`
#include <iostream>
struct A { char a; int b; char c; };
struct B { int b; char a; char c; };
int main() {
  std::cout << sizeof(A) << ' ' << sizeof(B) << '\n';
}`,
      ['6 6', '12 8', '12 12'],
      1,
      '12 8',
      'Each member sits at an address that is a multiple of its alignment (4 for `int`). In `A`, 3 padding bytes follow `a` and 3 follow `c`, giving 12. In `B` the two chars share the space after `b`, then 2 bytes pad the end to a multiple of 4, giving 8.',
    ),
    explain(
      'Size, alignment and padding',
      "`sizeof` is the object's size and `alignof` the address multiple it needs. The compiler inserts padding so each member is aligned and the whole struct's size is a multiple of its alignment; listing large members first wastes less. `alignas(16)` raises the alignment. An empty base or member still takes a byte, unless it is a base class (empty base optimisation) or marked `[[no_unique_address]]` (C++20). On this runner `long` is 4 bytes; on 64-bit Linux it is 8 and on Windows 4, so use `<cstdint>` types when the size matters.",
      cpp`
#include <iostream>
struct Empty {};
struct Plain { Empty e; int x; };
struct Packed { [[no_unique_address]] Empty e; int x; };
struct alignas(16) Wide { char c; };
int main() {
  std::cout << alignof(int) << ' ' << sizeof(Empty) << ' ' << sizeof(Plain) << ' ';
  std::cout << sizeof(Packed) << ' ' << sizeof(Wide) << ' ' << alignof(Wide) << '\n';
}`,
      { output: '4 1 8 4 16 16' },
    ),
    explain(
      'Aliasing, type punning and <bit>',
      "Strict aliasing: reading an object through a pointer of an unrelated type is undefined behaviour, so the compiler may assume two pointers of different types never overlap. `*reinterpret_cast<std::uint32_t*>(&f)` is such a read. The legal ways to look at bytes are `char`, `unsigned char` or `std::byte` access, `std::memcpy`, and C++20 `std::bit_cast`. `<bit>` (C++20) also gives `popcount`, `countl_zero`, `countr_zero`, `bit_width`, `bit_ceil` (next power of two), `rotl`/`rotr`, `has_single_bit` and `std::endian` for byte order.",
      cpp`
#include <bit>
#include <cstdint>
#include <iostream>
int main() {
  std::cout << std::hex << std::bit_cast<std::uint32_t>(1.0f) << std::dec << ' ';
  std::cout << std::popcount(0xF0u) << ' ' << std::countl_zero(1u) << ' ';
  std::cout << std::has_single_bit(64u) << ' ' << (std::endian::native == std::endian::little) << '\n';
}`,
      { output: '3f800000 4 31 1 1' },
    ),
    explain(
      'What the optimiser assumes',
      "The as-if rule lets the compiler change a program in any way that keeps its observable behaviour: output and `volatile` accesses. So `-O2` must print what `-O0` prints, only faster; the recorded run of the sample below used `-O2`. Undefined behaviour widens this licence: the compiler may assume it never happens, so `x + 1 > x` for `int` may become `true`, and a null check after a dereference may be dropped. `volatile` means every access counts, so it is not removed, but it is not thread synchronisation. C++23 `std::unreachable()` promises the compiler a point is never reached.",
      cpp`
#include <iostream>
int main() {
  unsigned long long sum = 0;
  for (unsigned i = 1; i <= 100000; ++i) sum += i;
  volatile int v = 7;
  v = v + 1;
  std::cout << sum << ' ' << v << '\n';
}`,
      { flags: ['-O2'], output: '5000050000 8' },
    ),
    explain(
      'Allocators and PMR arenas',
      "Containers get memory from an allocator; the default calls `operator new`. A class or a program can replace `operator new` (below it counts calls). `std::pmr` (C++17) containers take memory from a runtime-chosen resource: a `monotonic_buffer_resource` over a local buffer hands out memory by moving a pointer forward and frees everything at once when it dies, so building many small objects needs no heap calls. `std::pmr::vector<int>` is a `vector` that uses it.",
      cpp`
#include <cstdlib>
#include <iostream>
#include <memory_resource>
#include <new>
#include <vector>
static int calls = 0;
void* operator new(std::size_t n) { ++calls; return std::malloc(n); }
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }
int main() {
  std::vector<int> a;
  a.reserve(100);
  std::cout << calls << ' ';
  char buf[1024];
  std::pmr::monotonic_buffer_resource pool(buf, sizeof buf);
  std::pmr::vector<int> b(&pool);
  b.reserve(100);
  std::cout << calls << '\n';
}`,
      { output: '1 1' },
    ),
    explain(
      'Performance sanity and benchmarking',
      "Measure before changing code, and measure properly: build with optimisation, repeat the run, warm up first, use `steady_clock` for elapsed time (`system_clock` can jump), and use the result so the optimiser cannot delete the work. Cheap wins come first: pass big objects by `const&`, `reserve` before filling, `emplace_back`, `std::move` where you are done, contiguous containers. Small strings live inside the object (SSO), and `std::function` may store a small callable inside itself too, a small buffer optimisation that depends on the implementation (only function pointers and `reference_wrapper` are guaranteed). Do not trade clarity for a guess.",
      cpp`
#include <chrono>
#include <iostream>
int main() {
  using namespace std::chrono;
  auto t0 = steady_clock::now();
  long long s = 0;
  for (int i = 0; i < 1000; ++i) s += i;
  auto dt = steady_clock::now() - t0;
  std::cout << s << ' ' << (dt >= nanoseconds(0)) << '\n';
}`,
      { output: '499500 1' },
    ),
    watch('Watch the sizes: in `A` the `int` forces 3 bytes of padding after the first `char` and 3 after the last, so the struct is 12 bytes; reordering to `B` needs only 2 bytes of padding. It prints `12 8`.'),
    gotcha("Padding bytes hold unspecified values: never compare or hash a struct with `memcmp`, and never print them. A micro-benchmark without a used result, or built at `-O0`, measures nothing real. `volatile` is not atomic. In older code you will see `#pragma pack`, hand-made arenas, `memcpy` for punning and `register` hints; `bit_cast`, `std::pmr` and the optimiser replace them."),
    recap(
      'Alignment and padding set `sizeof`; list large members first, and use `<cstdint>` where the size must be exact.',
      'Read bytes with `char`, `memcpy` or `std::bit_cast`, not through an unrelated pointer; `<bit>` has `popcount` and friends.',
      'The as-if rule keeps observable behaviour; undefined behaviour lets the optimiser assume it never happens; `volatile` is not synchronisation.',
      '`pmr` arenas avoid heap calls; measure with `steady_clock`, use the result, and fix copies before anything exotic.',
    ),
  ],
};
