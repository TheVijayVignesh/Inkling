// C++ Chapter 6, part 2: the object model and memory/optimiser (WP-CPP-456). Predict-output keys are filled by the build.
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-object-model',
    lesson: {
      mentalModel: 'Value categories: lvalue (named, has identity), prvalue (pure value), xvalue (std::move(x)); a named T&& is an lvalue, and decltype(expr) gives T, T& or T&& for the three. Reference collapsing and std::forward<T>(x) pass arguments on unchanged. C++17 guaranteed elision builds a prvalue in place; NRVO is permitted, not required; return std::move(x) blocks it. A move steals and resets, should be noexcept, and leaves the source valid but unspecified. Placement new builds in your storage and needs destroy_at.',
      snippet: cpp`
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
      gotcha: 'std::move moves nothing, it only casts. return std::move(x) blocks elision, and a named T&& parameter is an lvalue until you forward or move it.',
    },
    questions: [
      po('a', 1, 'Strings are passed to two overloads. What does this program print?', cpp`
#include <iostream>
#include <string>
#include <utility>
void s(const std::string&) { std::cout << "C "; }
void s(std::string&&) { std::cout << "R "; }
int main() {
  std::string a = "x";
  s(a);
  s(a + "y");
  s(std::move(a));
  s("lit");
  std::cout << '\n';
}`, ['A concatenation and a literal both produce temporaries.']),
      po('b', 2, 'A named rvalue reference is passed on in different ways. What does this program print?', cpp`
#include <iostream>
#include <utility>
void g(int&) { std::cout << "L"; }
void g(int&&) { std::cout << "R"; }
int main() {
  int&& r = 5;
  g(r);
  g(std::move(r));
  g(static_cast<int&&>(r));
  g(r + 1);
  std::cout << '\n';
}`, ['The name `r` is an lvalue, whatever its declared type.']),
      mcq('c', 2, 'Which of these expressions is an xvalue?', [
        '`x`, a variable name',
        '`x + 1`',
        '`42`',
        '`std::move(x)`',
      ], 3, ['An xvalue is an expiring object; one of these is a cast that produces one.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <type_traits>
#include <utility>
int main() {
  int x = 0;
  std::cout << std::is_same_v<decltype(std::move(x)), int&&> << std::is_same_v<decltype(x + 1), int> << '\n';
}`, output: '11' }], reasoning: 'cppreference value category: std::move(x) is an xvalue (a function call whose return type is an rvalue reference); a name is an lvalue, x + 1 and a literal are prvalues. decltype of an xvalue expression is T&&.' }),
      po('d', 3, 'Construction traces under C++17 guaranteed elision. What does this program print?', cpp`
#include <iostream>
struct T {
  T(int) { std::cout << "c "; }
  T(const T&) { std::cout << "cp "; }
  T(T&&) { std::cout << "mv "; }
  ~T() { std::cout << "d "; }
};
T make() { return T(7); }
int main() {
  T x = make();
  T y = make();
  T z = T(8);
  std::cout << "| ";
}`, ['Every initialisation from a prvalue constructs the object in place.']),
      mcq('e', 3, 'A function builds a local `T x` and ends with `return std::move(x);`. What does that do compared with `return x;`?', [
        'Nothing: both are the same',
        'It makes the function faster, because it avoids a copy',
        'It blocks elision of the local and forces a move constructor call',
        'It copies instead of moving',
      ], 2, ['Elision of a returned local requires the plain name.'],
        { checks: [{ allowWarnings: true, code: cpp`
#include <iostream>
struct T {
  T(int) { std::cout << "c "; }
  T(const T&) { std::cout << "cp "; }
  T(T&&) { std::cout << "mv "; }
  ~T() { std::cout << "d "; }
};
T make() {
  T x(1);
  return std::move(x);
}
int main() { T r = make(); }`, output: 'c mv d d' }], reasoning: 'cppreference copy_elision: NRVO applies only when the operand of return is the name of a local; std::move(x) is a call, so the move constructor runs (the run shows c, mv, then both destructors).' }),
      mcq('f', 3, 'Does this code compile in C++17 or later?\n```cpp\nstruct N {\n  N() = default;\n  N(const N&) = delete;\n  N(N&&) = delete;\n};\nN make() { return N(); }\nint main() { N n = make(); }\n```', [
        'Yes: initialising from a prvalue needs no copy or move constructor',
        'No: returning by value needs an accessible copy or move constructor',
        'No: `N() = default` is not allowed together with deleted constructors',
        'Yes, but only with optimisation turned on',
      ], 0, ['Guaranteed elision does not call a constructor that can be deleted.'],
        { checks: [{ allowWarnings: true, code: cpp`
struct N {
  N() = default;
  N(const N&) = delete;
  N(N&&) = delete;
};
N make() { return N(); }
int main() { N n = make(); }`, exit: 0 }, { code: cpp`
struct N {
  N() = default;
  N(const N&) = delete;
  N(N&&) = delete;
};
N make() {
  N local;
  return local;
}
int main() { N n = make(); }`, error: { line: 8, contains: 'deleted' } }] }),
      sa('g', 4, 'Which C++20 function constructs an object at a given address and is the checked replacement for placement `new`? (Give its name with the `std::` prefix.)', ['std::construct_at', 'construct_at', 'std::construct_at()', 'construct_at()'], ['Its counterpart for ending the lifetime is `std::destroy_at`.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <memory>
int main() {
  alignas(int) unsigned char buf[sizeof(int)];
  int* p = std::construct_at(reinterpret_cast<int*>(buf), 5);
  std::cout << *p << '\n';
  std::destroy_at(p);
}`, output: '5' }] }),
      po('h', 4, 'The `noexcept` operator reports the specification of the call without running it. What does this program print?', cpp`
#include <iostream>
#include <type_traits>
#include <utility>
template <class T>
void swap3(T& a, T& b) noexcept(std::is_nothrow_move_constructible_v<T>) {
  T t = std::move(a); a = std::move(b); b = std::move(t);
}
struct Fast { Fast() = default; Fast(Fast&&) noexcept {} Fast& operator=(Fast&&) = default; };
struct Slow { Slow() = default; Slow(Slow&&) noexcept(false) {} Slow& operator=(Slow&&) = default; };
int main() {
  int i = 1, j = 2;
  Fast f1, f2;
  Slow s1, s2;
  std::cout << noexcept(swap3(i, j)) << noexcept(swap3(f1, f2)) << noexcept(swap3(s1, s2)) << '\n';
}`, ['`noexcept(cond)` follows the trait of the type, so each type decides its own call.']),
    ],
  },

  {
    concept: 'cpp-memory-optimizer',
    lesson: {
      mentalModel: 'Alignment and padding set sizeof; list large members first and use <cstdint> where the size must be exact. Read bytes with char, memcpy or std::bit_cast, not through an unrelated pointer; <bit> has popcount, countl_zero and endian. The as-if rule keeps observable behaviour; undefined behaviour lets the optimiser assume it never happens; volatile is not synchronisation. pmr arenas avoid heap calls; measure with steady_clock, use the result, and fix copies before anything exotic.',
      snippet: cpp`
#include <iostream>
struct A { char a; int b; char c; };
struct B { int b; char a; char c; };
int main() {
  std::cout << sizeof(A) << ' ' << sizeof(B) << '\n';
}`,
      gotcha: 'Padding bytes hold unspecified values: never compare or hash a struct with memcmp. A benchmark whose result is unused, or built at -O0, measures nothing real. volatile is not atomic.',
    },
    questions: [
      po('a', 1, 'Members are listed in different orders. What does this program print?', cpp`
#include <iostream>
struct S1 { short a; char b; int c; };
struct S2 { char a; short b; char c; };
int main() {
  std::cout << sizeof(S1) << ' ' << sizeof(S2) << '\n';
}`, ['`short` needs a multiple of 2, `int` a multiple of 4; the size is a multiple of the largest alignment.']),
      po('b', 2, 'Alignment is raised with `alignas`. What does this program print?', cpp`
#include <iostream>
struct alignas(16) Slot { char c; };
struct Pair { Slot s; char d; };
int main() {
  std::cout << sizeof(Slot) << ' ' << alignof(Slot) << ' ' << sizeof(Pair) << '\n';
}`, ['A member that needs 16-byte alignment makes the whole struct 16-byte aligned.']),
      mcq('c', 2, 'Which line reads the bits of a `float f` as a `std::uint32_t` without undefined behaviour?', [
        '`std::uint32_t u = *reinterpret_cast<std::uint32_t*>(&f);`',
        '`std::uint32_t u = std::bit_cast<std::uint32_t>(f);`',
        '`std::uint32_t u = static_cast<std::uint32_t>(f);`',
        '`std::uint32_t u = (std::uint32_t&)f;`',
      ], 1, ['Two of them read through an unrelated pointer type; one converts the value instead of the bits.'],
        { checks: [{ code: cpp`
#include <bit>
#include <cstdint>
#include <iostream>
int main() {
  float f = 1.0f;
  std::cout << std::hex << std::bit_cast<std::uint32_t>(f) << std::dec << ' ' << static_cast<std::uint32_t>(f) << '\n';
}`, output: '3f800000 1' }], reasoning: 'cppreference reinterpret_cast (type aliasing): reading an object through a glvalue of an unrelated type is undefined behaviour; memcpy or std::bit_cast are the supported alternatives. static_cast converts the value (1.0f becomes 1), not the bits, as the run shows.' }),
      po('d', 3, 'Bit utilities from `<bit>`. What does this program print?', cpp`
#include <bit>
#include <iostream>
int main() {
  std::cout << std::popcount(0b101101u) << ' ' << std::countr_zero(40u) << ' ';
  std::cout << std::bit_width(255u) << ' ' << std::rotl(3u, 2) << ' ' << std::bit_ceil(5u) << '\n';
}`, ['45 has four one-bits; 40 is 101000 in binary; `bit_width` is the number of bits needed.']),
      mcq('e', 3, 'Why may an optimising compiler turn `x + 1 > x` into `true` for an `int x`?', [
        'Because `int` is always wide enough to hold any sum',
        'Because signed overflow is undefined behaviour, so the compiler may assume it never happens',
        'Because the as-if rule forbids comparisons from running',
        'Because `-O2` makes integers wrap around',
      ], 1, ['A program that overflows a signed integer has no defined meaning.'],
        reason('cppreference undefined behavior: `return x + 1 > x;` is either true or UB due to signed overflow, and compilers may compile it to return true. The as-if rule only preserves observable behaviour of defined programs; -O2 does not change the language.')),
      sa('f', 3, 'Which `std::pmr` resource hands out memory from a buffer by moving a pointer forward and frees everything only when the resource dies? (Give the class name.)', ['monotonic_buffer_resource', 'std::pmr::monotonic_buffer_resource', 'pmr::monotonic_buffer_resource'], ['The name says memory only ever grows.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <memory_resource>
#include <vector>
int main() {
  char buf[256];
  std::pmr::monotonic_buffer_resource pool(buf, sizeof buf);
  std::pmr::vector<int> v(&pool);
  v.push_back(1);
  v.push_back(2);
  v.push_back(3);
  std::cout << v[0] + v[1] + v[2] << '\n';
}`, output: '6' }] }),
      fix('g', 4, 'The function only reads the vector, so no `Big` should be copied: the program should print `0`. It prints `3`. Which line is wrong?', cpp`
#include <iostream>
#include <vector>
struct Big {
  int id = 0;
  Big() = default;
  Big(const Big& o) : id(o.id) { ++copies; }
  static inline int copies = 0;
};
int total(std::vector<Big> v) { return int(v.size()); }
int main() {
  std::vector<Big> v(3);
  Big::copies = 0;
  total(v);
  std::cout << Big::copies << '\n';
}`, [9], ['Passing by value copies the whole vector.'], { line: 9, text: 'int total(const std::vector<Big>& v) { return int(v.size()); }' }, '0'),
    ],
  },
];
