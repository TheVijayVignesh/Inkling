// C++ Chapter 1 · Classes and resources, part 1: classes, const, RAII (WP-CPP-01). Every sample is compiled and run by
// build-stage1.mjs (-std=c++23 -fno-exceptions); the exception paragraph is docs-verified prose and is not run.
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-classes': [
    cppref('cpp/language/classes', 'Class declaration'),
    cppref('cpp/language/constructor', 'Constructors and member initializer lists'),
    cppref('cpp/language/explicit', 'explicit specifier'),
    cppref('cpp/language/static', 'static members'),
  ],
  'cpp-const': [
    cppref('cpp/language/cv', 'const and volatile qualifiers'),
    cppref('cpp/language/member_functions', 'Member functions (const-qualified)'),
    cpg('rconst-immutable', 'Con.1: by default, make objects immutable'),
  ],
  'cpp-raii': [
    cppref('cpp/language/raii', 'RAII'),
    cppref('cpp/language/destructor', 'Destructors'),
    cppref('cpp/language/throw', 'throw expression (stack unwinding)'),
    cpg('rr-raii', 'R.1: manage resources automatically using RAII'),
  ],
};

export default {
  // ---------------------------------------------------------------- classes
  'cpp-classes': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
class Rect {
 public:
  Rect(int w, int h) : w_(w), h_(h) {}
  int area() { return w_ * h_; }
 private:
  int w_;
  int h_;
};
int main() {
  Rect r(3, 4);
  std::cout << r.area() << '\n';
}`,
      ['12', '7', 'It does not compile: w_ is private'],
      0,
      '12',
      'The constructor stores 3 and 4; `area()` is a member function, so it may use the private members. Only code outside the class cannot touch `w_`.',
    ),
    explain(
      'Anatomy of a class',
      "A class bundles data members with the member functions that work on them. `public:` members can be used by anyone; `private:` members only by the class's own functions, which lets the class keep its data consistent. A trailing underscore (`total_`) is a common convention for data members. A member function's `this` is a pointer to the object it was called on, and `total_` means `this->total_`. A `struct` is the same thing with `public` as the default. `int total_ = 0;` gives the member a starting value.",
      cpp`
#include <iostream>
class Counter {
 public:
  void add(int n) { total_ += n; }
  int total() { return total_; }
 private:
  int total_ = 0;
};
int main() {
  Counter c;
  c.add(2);
  c.add(5);
  std::cout << c.total() << '\n';
}`,
      { output: '7' },
    ),
    explain(
      'Constructors and the initialiser list',
      "A constructor has the class's name, no return type, and runs when an object is created. After the colon comes the member-initialiser list: it builds each member directly, instead of building it empty and assigning in the body. Members are always initialised in the order they are declared in the class, whatever order the list is written in (clang warns about a mismatch with `-Wreorder`). A `const` member or a reference member can only be set in this list.",
      cpp`
#include <iostream>
struct Tag {
  Tag(const char* n) { std::cout << n << ' '; }
};
class Pair {
 public:
  Pair() : a_("a"), b_("b") {}
 private:
  Tag a_;
  Tag b_;
};
int main() {
  Pair p;
  std::cout << '\n';
}`,
      { output: 'a b' },
    ),
    explain(
      'Default member values and = default',
      "A member can carry its starting value in the class, as in `int hp_ = 100;`. A constructor that does not mention `hp_` uses it, and one that does overrides it. If you declare no constructor, the compiler writes a default one; as soon as you declare any, it does not. `Unit() = default;` asks for the compiler's version back, so a class can have both a no-argument constructor and others. A constructor may also delegate to another, as in `Unit() : Unit(100) {}`; a plain `int` member with no value is left uninitialised (garbage).",
      cpp`
#include <iostream>
class Unit {
 public:
  Unit() = default;
  Unit(int hp) : hp_(hp) {}
  int hp() { return hp_; }
 private:
  int hp_ = 100;
};
int main() {
  Unit a;
  Unit b(5);
  std::cout << a.hp() << ' ' << b.hp() << '\n';
}`,
      { output: '100 5' },
    ),
    explainErr(
      'explicit stops silent conversions',
      "A constructor that can be called with one argument is also a conversion: `show(3.0)` could quietly build a `Meters` from a `double`. Writing `explicit` before the constructor forbids that, so the caller must say `Meters(3.0)`. Mark every one-argument constructor `explicit` unless the conversion is exactly what you want. In the sample, line 11 does not compile; line 10 does.",
      cpp`
class Meters {
 public:
  explicit Meters(double v) : v_(v) {}
  double value() { return v_; }
 private:
  double v_;
};
void show(Meters m) { (void)m; }
int main() {
  show(Meters(3.0));
  show(3.0);
}`,
      11,
      'no matching function',
    ),
    explain(
      'static members and = delete',
      "A `static` data member exists once for the whole class, not once per object, and a `static` member function has no `this`. Since C++17, `static inline int count_ = 0;` defines it right in the class. `= delete` removes a function: `Temp(const Temp&) = delete;` forbids copying an object, and any use is a compile error. Older code hid the copy operations by declaring them `private` and never defining them.",
      cpp`
#include <iostream>
class Id {
 public:
  Id() { ++count_; }
  Id(const Id&) = delete;
  static int count() { return count_; }
 private:
  static inline int count_ = 0;
};
int main() {
  Id a, b, c;
  std::cout << Id::count() << '\n';
}`,
      { output: '3' },
    ),
    watch('Watch the order: the two members are built in the order they are declared, `a_` then `b_`, and only after both does the constructor body run. It prints `a b`.'),
    gotcha("Older code sets members in the constructor body (`w_ = w;`), which first default-builds the member and then overwrites it, and cannot work at all for `const` and reference members; use the initialiser list. Coming from Java or Python: `Rect r(3, 4);` creates the object right there on the stack, with no `new`, and a copy of `r` is another object, not another name for it. In older code you will also meet `typedef struct {...} Name;` and `NULL`."),
    recap(
      'A class keeps its data `private` and exposes member functions; `struct` is a class whose default is `public`.',
      'The initialiser list builds members in declaration order; `const` and reference members need it.',
      '`explicit` forbids silent conversions from a one-argument constructor.',
      '`static` members are shared by the class; `= default` and `= delete` keep or remove a special function.',
    ),
  ],

  // ---------------------------------------------------------------- const
  'cpp-const': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
class Box {
 public:
  const char* kind() { return "plain"; }
  const char* kind() const { return "const"; }
};
int main() {
  Box b;
  const Box& cb = b;
  std::cout << b.kind() << ' ' << cb.kind() << '\n';
}`,
      ['plain plain', 'plain const', 'const const'],
      1,
      'plain const',
      'Two member functions may differ only by `const`. The compiler picks the const one when the object is reached through a const reference, and the other one otherwise.',
    ),
    explain(
      'const member functions',
      "A `const` after a member function's parameter list is a promise: this function does not change the object. Inside it, assigning to a data member is a compile error. A `const` object, or a reference or pointer to one, can call only `const` member functions. So mark every function that only reads, such as getters: `int get() const`.",
      cpp`
#include <iostream>
class Temp {
 public:
  explicit Temp(int c) : c_(c) {}
  int get() const { return c_; }
  void set(int c) { c_ = c; }
 private:
  int c_;
};
int main() {
  const Temp t(5);
  Temp u(1);
  u.set(t.get() + 1);
  std::cout << t.get() << ' ' << u.get() << '\n';
}`,
      { output: '5 6' },
    ),
    explain(
      'const with pointers',
      "Read a declaration from right to left. `const int* p` is \"p is a pointer to a const int\": you cannot write through `p`, but `p` may point elsewhere. `int* const q` is \"q is a const pointer to int\": `q` is fixed, but you may write through it. `const int* const` freezes both. The `const` in a parameter `const std::string& s` is the first kind: the function may read the object but not change it.",
      cpp`
#include <iostream>
int main() {
  int a = 1, b = 2;
  const int* p = &a;
  p = &b;
  int* const q = &a;
  *q = 7;
  std::cout << *p << ' ' << a << '\n';
}`,
      { output: '2 7' },
    ),
    explain(
      'const overload pairs and mutable',
      "A class often has two versions of an accessor: a non-const one that returns a reference you can write through, and a const one that returns a `const` reference. The compiler chooses by the constness of the object. A data member marked `mutable` may be changed even inside a `const` function; use it only for things that are not part of the object's visible value, such as a counter or a cache.",
      cpp`
#include <iostream>
class Buf {
 public:
  int& at(int i) { return d_[i]; }
  const int& at(int i) const { return d_[i]; }
  int reads() const { return reads_; }
  int peek(int i) const { ++reads_; return d_[i]; }
 private:
  int d_[3] = {4, 5, 6};
  mutable int reads_ = 0;
};
int main() {
  Buf b;
  b.at(0) = 40;
  const Buf& cb = b;
  cb.peek(0);
  cb.peek(1);
  std::cout << cb.at(0) << ' ' << cb.reads() << '\n';
}`,
      { output: '40 2' },
    ),
    explainErr(
      'Why const spreads',
      "Once a parameter is `const&`, every function it calls must be `const` too, or the call is rejected. In the sample, `report` takes a `const Counter&` and calls `bump`, which changes the object: line 9 does not compile. The cure is not a cast but to mark the genuine readers `const`, starting with the small getters and working up. Const-correct code lets callers pass things as `const&` safely, and the compiler checks the promise for you.",
      cpp`
class Counter {
 public:
  void bump() { ++n_; }
  int n() const { return n_; }
 private:
  int n_ = 0;
};
void report(const Counter& c) {
  c.bump();
}
int main() {
  Counter c;
  report(c);
}`,
      9,
      'not marked const',
    ),
    watch('Watch the two objects: `t` is const, so only `get()` may be called on it; `u` is an ordinary object that `set` changes to 6. It prints `5 6`.'),
    gotcha("`const_cast` can remove `const`, but writing to an object that was created `const` is undefined behaviour, so treat it as a last resort for old interfaces. A `const` on a by-value return (`const int f()`) does nothing useful. Older code spelled constants `#define LIMIT 10` instead of `const int kLimit = 10;`, and wrote `int const* p`, which means the same as `const int* p`."),
    recap(
      'Put `const` after a member function that only reads; const objects can call only those.',
      'Read pointer declarations right to left: `const T*` freezes the data, `T* const` freezes the pointer.',
      'Const and non-const overloads can coexist; `mutable` is for hidden bookkeeping only.',
      'Const spreads: a `const&` parameter can only call `const` functions.',
    ),
  ],

  // ---------------------------------------------------------------- RAII
  'cpp-raii': [
    guess(
      'In which order do the messages appear?',
      cpp`
#include <iostream>
struct Noisy {
  const char* name;
  explicit Noisy(const char* n) : name(n) { std::cout << '+' << name << ' '; }
  ~Noisy() { std::cout << '-' << name << ' '; }
};
int main() {
  Noisy a("a");
  {
    Noisy b("b");
  }
  Noisy c("c");
  std::cout << '\n';
}`,
      ['+a +b -b +c, a newline, then -c -a', '+a +b +c -c -b -a, with the newline last', '+a +b -b +c -a -c, then the newline'],
      0,
      '+a +b -b +c\n-c -a',
      'An object is destroyed when its scope ends: `b` at the inner brace, `c` and `a` when `main` ends, after the newline, in reverse order of creation.',
    ),
    explain(
      'The destructor runs at scope exit',
      "A destructor is a member function named `~ClassName` that runs automatically when an object's scope ends, on every way out: the closing brace, `return`, `break`. Objects of one scope are destroyed in the reverse of the order they were created, so the last thing built is the first thing released. Unlike a Java `finally` or a Python `with`, you write the cleanup once, in the class, and every user of the class gets it.",
      cpp`
#include <iostream>
struct Noisy {
  const char* name;
  explicit Noisy(const char* n) : name(n) { std::cout << '+' << name << ' '; }
  ~Noisy() { std::cout << '-' << name << ' '; }
};
int main() {
  for (int i = 0; i < 2; i++) {
    Noisy n("loop");
    std::cout << "body ";
  }
  std::cout << '\n';
}`,
      { output: '+loop body -loop +loop body -loop' },
    ),
    explain(
      'A class that owns memory',
      "RAII, resource acquisition is initialisation, ties a resource to an object's lifetime: the constructor acquires it, the destructor releases it. `new int[n]()` allocates `n` zeroed ints (C++'s `malloc`), and `delete[]` frees an array (its `free`); memory from `new[]` needs `delete[]`, and plain `delete` on it is undefined behaviour. The class below holds the only raw pointer, and its destructor holds the only `delete[]`. Copying it would give two owners and a double free, so the copy operations are deleted (Chapter 2 shows how to copy properly).",
      cpp`
#include <iostream>
class Buffer {
 public:
  explicit Buffer(std::size_t n) : p_(new int[n]()) { std::cout << "alloc\n"; }
  ~Buffer() { delete[] p_; std::cout << "free\n"; }
  Buffer(const Buffer&) = delete;
  Buffer& operator=(const Buffer&) = delete;
  int& at(std::size_t i) { return p_[i]; }
 private:
  int* p_;
};
int main() {
  Buffer b(3);
  b.at(1) = 5;
  std::cout << b.at(0) + b.at(1) << '\n';
}`,
      { output: 'alloc\n5\nfree' },
    ),
    explain(
      'Order and early exits',
      "Destructors run on every path out of a scope, so an early `return` still cleans up what was built so far. Members are constructed in declaration order and destroyed in the reverse order. A temporary, such as `Noisy(\"t\");` on its own, is destroyed at the end of the statement that created it. In the sample, `run(true)` leaves before `y` exists, so `y` is never created or destroyed.",
      cpp`
#include <iostream>
struct Noisy {
  const char* name;
  explicit Noisy(const char* n) : name(n) { std::cout << '+' << name << ' '; }
  ~Noisy() { std::cout << '-' << name << ' '; }
};
void run(bool early) {
  Noisy x("x");
  if (early) return;
  Noisy y("y");
}
int main() {
  run(true);
  std::cout << '\n';
  run(false);
  std::cout << '\n';
}`,
      { output: '+x -x\n+x +y -y -x' },
    ),
    explain(
      'Guards: RAII beyond memory',
      "The same pattern manages anything that must be released: a lock, a file, a transaction, an indentation level in a log. The standard library ships the guards: `std::lock_guard` locks a mutex in its constructor and unlocks it in its destructor, and `std::fstream` closes its file; those need threads and files, which this runner does not have, so here you read about them and write your own. Who frees? The type answers: a `std::string`, `std::vector` or (later) `std::unique_ptr` owns and releases itself, while a raw `T*` or `T&` parameter only looks.",
      cpp`
#include <iostream>
class Section {
 public:
  explicit Section(const char* n) : n_(n) { std::cout << "enter " << n_ << '\n'; }
  ~Section() { std::cout << "leave " << n_ << '\n'; }
 private:
  const char* n_;
};
void work() {
  Section s("work");
  std::cout << "doing\n";
}
int main() { work(); }`,
      { output: 'enter work\ndoing\nleave work' },
    ),
    explainErr(
      'Exceptions and unwinding (not run here)',
      "When an exception leaves a scope, the destructors of the objects already built there run, in reverse order. That stack unwinding is why C++ needs no `finally`: the same destructors clean up on a normal exit and on an error. The cppreference page on `throw` states this rule. This runner compiles with `-fno-exceptions`, so `throw` is a compile error (line 6 below) and this part is reading only.",
      cpp`
struct Guard {
  ~Guard() {}
};
int main() {
  Guard g;
  throw 1;
}`,
      6,
      'exceptions',
    ),
    watch('Watch the loop: each pass builds `n` (the `+loop`), runs the body, and destroys `n` at the closing brace (the `-loop`). It prints `+loop body -loop +loop body -loop`.'),
    gotcha("An object created with `new` has no scope to end: its destructor runs only when you `delete` it, so a forgotten `delete` is the same leak as a forgotten `free`. That is why application code uses RAII types instead of calling `new` and `delete` itself. Older code cleans up by hand at every exit, or jumps to a `cleanup:` label."),
    recap(
      'A destructor runs when its object goes out of scope, on every exit path, in reverse order of creation.',
      'RAII: the constructor acquires a resource and the destructor releases it, so cleanup cannot be forgotten.',
      'Guard classes (locks, files, scope markers) use the same pattern; the type shows who owns what.',
      'Exceptions run the same destructors (stack unwinding); this runner has exceptions off.',
    ),
  ],
};
