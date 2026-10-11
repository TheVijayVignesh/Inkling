// C++ Chapter 2 · Value semantics and ownership, part 1: copy and move (WP-CPP-23). Every sample is compiled and run by
// build-stage1.mjs (-std=c++23 -fno-exceptions). Double free and other undefined behaviour is described, never run.
import { cpp, guess, explain, watch, gotcha, recap, cppref, cpg } from '../helpers.mjs';

export const sources = {
  'cpp-copy': [
    cppref('cpp/language/copy_constructor', 'Copy constructors'),
    cppref('cpp/language/copy_assignment', 'Copy assignment operator'),
    cppref('cpp/language/rule_of_three', 'Rule of three/five/zero'),
    cpg('rc-zero', 'C.20: if you can avoid defining default operations, do'),
  ],
  'cpp-move': [
    cppref('cpp/utility/move', 'std::move'),
    cppref('cpp/language/move_constructor', 'Move constructors'),
    cppref('cpp/language/copy_elision', 'Copy elision'),
    cpg('rc-move-noexcept', 'C.66: make move operations noexcept'),
  ],
};

export default {
  // ---------------------------------------------------------------- copy
  'cpp-copy': [
    guess(
      'Every `copy` message comes from the copy constructor. How many times does this program print it?',
      cpp`
#include <iostream>
struct T {
  T() = default;
  T(const T&) { std::cout << "copy "; }
};
void byValue(T) {}
void byRef(const T&) {}
int main() {
  T a;
  T b = a;
  byValue(a);
  byRef(a);
  std::cout << '\n';
}`,
      ['once', 'twice', 'three times'],
      1,
      'copy copy',
      '`T b = a;` builds a new object from `a`, a copy. `byValue(a)` copies `a` into the parameter. `byRef` binds a reference to `a` itself, so nothing is copied.',
    ),
    explain(
      'What a copy is',
      "In C++ `T b = a;` makes a second, independent object with the same value. Changing `b` never changes `a`, for ints, structs, strings and vectors alike. Coming from Java or Python: `b = a` there copies a reference, so both names reach one object; here it copies the object. To get aliasing in C++ you must ask for it, with a reference or a pointer. Passing an argument by value, returning by value and `v.push_back(x)` all make copies too.",
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> a = {1, 2, 3};
  std::vector<int> b = a;
  b[0] = 9;
  std::cout << a[0] << ' ' << b[0] << '\n';
}`,
      { output: '1 9' },
    ),
    explain(
      'The copy constructor and copy assignment',
      "Two special member functions define a copy. The copy constructor `T(const T&)` builds a new object from an existing one. The copy assignment operator `T& operator=(const T&)` overwrites an object that already exists. `T b = a;` and `T b(a);` call the constructor, even with an `=` sign; `b = a;` on an existing `b` calls the assignment. If you write neither, the compiler writes both and copies each member in turn.",
      cpp`
#include <iostream>
struct L {
  L() { std::cout << "make "; }
  L(const L&) { std::cout << "copy "; }
  L& operator=(const L&) {
    std::cout << "assign ";
    return *this;
  }
};
int main() {
  L a;
  L b = a;
  L c;
  c = a;
  std::cout << '\n';
}`,
      { output: 'make copy make assign' },
    ),
    explain(
      'The default copy is shallow',
      "The compiler's copy copies each member, and copying a pointer copies the address, not the thing it points at. After `Slot b = a;` both objects hold the same pointer, so a write through one shows in the other. In the sample nothing frees the block, to keep it safe. Give the class a destructor that does `delete p_` and both objects would delete the same block: a double free, undefined behaviour, the bug from the C track, now inside a class. Not run here.",
      cpp`
#include <iostream>
class Slot {
 public:
  explicit Slot(int v) : p_(new int(v)) {}
  int get() const { return *p_; }
  void set(int v) { *p_ = v; }
 private:
  int* p_;
};
int main() {
  Slot a(1);
  Slot b = a;
  b.set(5);
  std::cout << a.get() << ' ' << b.get() << '\n';
}`,
      { output: '5 5' },
    ),
    explain(
      'The rule of three',
      "A class that owns a resource needs a destructor to release it, a copy constructor that makes a new resource, and a copy assignment that copies into the existing one. If you write one of the three you almost certainly need all three: the rule of three. Below, `Cell` owns one heap `int`. The copy constructor allocates a fresh `int` holding the same value, so the copies are independent. Copying the value in `operator=` is also safe when you write `a = a`.",
      cpp`
#include <iostream>
class Cell {
 public:
  explicit Cell(int v) : p_(new int(v)) {}
  Cell(const Cell& o) : p_(new int(*o.p_)) {}
  Cell& operator=(const Cell& o) { *p_ = *o.p_; return *this; }
  ~Cell() { delete p_; }
  int get() const { return *p_; }
  void set(int v) { *p_ = v; }
 private:
  int* p_;
};
int main() {
  Cell a(1);
  Cell b = a;
  b.set(5);
  std::cout << a.get() << ' ' << b.get() << '\n';
}`,
      { output: '1 5' },
    ),
    explain(
      'Copy-and-swap, and by value or const&',
      "When assignment must replace a whole resource, take the parameter by value: the copy is made before anything is touched, then `std::swap` the pointers and the parameter's destructor frees the old resource. This is copy-and-swap, and it handles `a = a` and a failed copy without special code. The same by-value rule explains parameters: pass cheap types (`int`, `double`) by value and big ones by `const&` so no copy happens, unless the function needs its own copy anyway.",
      cpp`
#include <iostream>
#include <utility>
class Cell {
 public:
  explicit Cell(int v) : p_(new int(v)) {}
  Cell(const Cell& o) : p_(new int(*o.p_)) {}
  Cell& operator=(Cell o) { std::swap(p_, o.p_); return *this; }
  ~Cell() { delete p_; }
  int get() const { return *p_; }
 private:
  int* p_;
};
int main() {
  Cell a(1), b(2);
  b = a;
  Cell& r = b;
  b = r;
  std::cout << a.get() << ' ' << b.get() << '\n';
}`,
      { output: '1 1' },
    ),
    watch('Watch the copy: `b` is built from `a` with its own `int`, `b.set(5)` changes only that one, and `a` still holds 1. It prints `1 5`.'),
    gotcha("Never leave the compiler's copy in place for a class that holds a raw owning pointer: it compiles, runs, and double-frees at scope exit. Either write all three, or (better) hold a `std::string`, `std::vector` or smart pointer so the compiler's copy is already correct, as the next two lessons show. In older code you will see the copy operations declared `private` and left undefined to forbid copying; `= delete` is the modern spelling."),
    recap(
      '`T b = a;` makes an independent copy; Java and Python alias, C++ copies unless you use a reference or pointer.',
      'The copy constructor builds a new object, the copy assignment overwrites an existing one.',
      "The compiler's copy copies pointers, not what they point at: shallow, and a double free once a destructor deletes.",
      'Rule of three: destructor, copy constructor and copy assignment come together; copy-and-swap makes assignment safe.',
    ),
  ],

  // ---------------------------------------------------------------- move
  'cpp-move': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <utility>
struct T {
  T() {}
  T(const T&) { std::cout << "copy "; }
  T(T&&) { std::cout << "move "; }
};
T make() { return T(); }
int main() {
  T a = make();
  T b = a;
  T c = std::move(b);
  std::cout << '\n';
}`,
      ['copy move', 'move copy move', 'copy copy move'],
      0,
      'copy move',
      "`make()` constructs its result straight into `a`: no copy and no move. `T b = a;` copies, because `a` is a named object. `std::move(b)` lets the compiler pick the move constructor `T(T&&)`.",
    ),
    explain(
      'Moving: steal instead of copy',
      "Copying a big owner is expensive. A move constructor `T(T&&)` takes the contents of an object that is about to be thrown away: it copies the pointer and leaves the source empty. `T&&` is an rvalue reference, which binds to temporaries and to objects marked with `std::move`. The source stays a valid object whose destructor still runs, so a move must leave it destructible: `std::exchange(x, y)` sets `x` to `y` and returns the old `x`, which makes this a one-liner. Move assignment must first free what the target owns; `this != &o` guards `x = std::move(x)`.",
      cpp`
#include <iostream>
#include <utility>
class Cell {
 public:
  explicit Cell(int v) : p_(new int(v)) {}
  Cell(Cell&& o) noexcept : p_(std::exchange(o.p_, nullptr)) {}
  Cell& operator=(Cell&& o) noexcept {
    if (this != &o) { delete p_; p_ = std::exchange(o.p_, nullptr); }
    return *this;
  }
  ~Cell() { delete p_; }
  bool empty() const { return p_ == nullptr; }
 private:
  int* p_;
};
int main() {
  Cell a(4);
  Cell b = std::move(a);
  std::cout << a.empty() << ' ' << b.empty() << '\n';
}`,
      { output: '1 0' },
    ),
    explain(
      'std::move is only a cast',
      "`std::move(x)` moves nothing. It is a cast to `T&&` that tells overload resolution \"this object may be emptied\", so a move constructor or move assignment can be chosen. Whether anything moves depends on those functions. A `const` object cannot be emptied: `std::move` of a const object gives a `const T&&`, which cannot bind to `T&&`, so the copy constructor runs. Using the source afterwards: the standard library leaves its moved-from objects valid but unspecified, so assign to them or destroy them, and do not rely on their value.",
      cpp`
#include <iostream>
#include <utility>
struct M {
  M() {}
  M(const M&) { std::cout << "copy "; }
  M(M&&) { std::cout << "move "; }
};
int main() {
  M a;
  M b = a;
  M c = std::move(a);
  const M k;
  M d = std::move(k);
  std::cout << '\n';
}`,
      { output: 'copy move copy' },
    ),
    explain(
      'Move assignment and noexcept',
      "Move assignment `T& operator=(T&&)` does the same for an existing object. Mark both move operations `noexcept`, a promise that they do not throw (Chapter 3 covers it fully). The standard library checks that promise: when a `std::vector` grows it relocates its elements, and in a normal build it moves them only if the move is `noexcept`, otherwise it copies so a failure cannot lose data. This runner has exceptions off, so libc++ moves both types below (a normal build would show `b-copy` instead of `b-move`); the trait `is_nothrow_move_constructible_v` is what the library asks.",
      cpp`
#include <iostream>
#include <type_traits>
#include <vector>
struct A { A() {} A(A&&) noexcept {} };
struct B {
  B() {}
  B(const B&) { std::cout << "b-copy "; }
  B(B&&) { std::cout << "b-move "; }
};
int main() {
  std::cout << std::is_nothrow_move_constructible_v<A>;
  std::cout << std::is_nothrow_move_constructible_v<B> << ' ';
  std::vector<B> v;
  v.reserve(1);
  v.emplace_back();
  v.emplace_back();
  std::cout << '\n';
}`,
      { output: '10 b-move' },
    ),
    explain(
      'Rule of zero, rule of five',
      "Declaring a destructor, copy constructor or copy assignment stops the compiler writing the move operations, and a move request then quietly falls back to copying. The rule of five says: if you write any of the five (destructor, copy and move constructor, copy and move assignment), consider all five. The better rule of zero: write none, and hold members that already manage themselves (`std::string`, `std::vector`, smart pointers), so the compiler's versions are right. Here `Plain` has no destructor and moves; `Loud` declares one and copies.",
      cpp`
#include <iostream>
#include <utility>
struct Tag {
  Tag() {}
  Tag(const Tag&) { std::cout << "copy "; }
  Tag(Tag&&) { std::cout << "move "; }
};
struct Plain { Tag t; };
struct Loud {
  Tag t;
  ~Loud() {}
};
int main() {
  Plain p;
  Plain q = std::move(p);
  Loud l;
  Loud m = std::move(l);
  std::cout << '\n';
}`,
      { output: 'move copy' },
    ),
    explain(
      'Returning, eliding and sink parameters',
      "Return a local by name (`return t;`) and the compiler already treats it as movable; `return std::move(t);` is worse, because it blocks the optimisation that builds the result in place (clang warns). Since C++17, any temporary that initialises an object, as in `return T();`, `T e = T();` or `keep(v, fresh())`, is built in place with no copy or move. A sink parameter takes its argument by value because the function keeps it: callers pass a copy, a move or a temporary, and the function moves from it once, on its last use.",
      cpp`
#include <iostream>
#include <utility>
#include <vector>
struct T {
  T() {}
  T(const T&) { std::cout << "copy "; }
  T(T&&) { std::cout << "move "; }
};
T fresh() { return T(); }
void keep(std::vector<T>& v, T t) { v.push_back(std::move(t)); }
int main() {
  std::vector<T> v;
  v.reserve(4);
  T a;
  keep(v, a);
  keep(v, fresh());
  std::cout << '\n';
}`,
      { output: 'copy move move' },
    ),
    watch('Watch `std::move`: it is only a cast, so `Cell b = std::move(a);` runs the move constructor, which takes the pointer and leaves `a` empty. It prints `1 0`.'),
    gotcha("Never read a moved-from object expecting its old value: a moved-from `std::string` or `std::vector` is valid but unspecified, so only call functions that need no precondition, such as `clear()`, assignment or `empty()`. Moving a `const` object, or an `int`, just copies. Coming from Java or Python: nothing moves behind your back from a named variable; you ask with `std::move`. In older code, `auto_ptr` copied by moving (removed in C++17) and `swap` tricks stood in for moves."),
    recap(
      '`T(T&&)` and `operator=(T&&)` steal from an object that is about to be discarded and leave it destructible.',
      '`std::move` is a cast to `T&&`; it moves nothing itself, and a `const` source is copied.',
      'Mark move operations `noexcept`, or a normal-build `std::vector` copies on growth; prefer the rule of zero, else write all five.',
      'Return locals by name and temporaries directly; take sink parameters by value and `std::move` them once.',
    ),
  ],
};
