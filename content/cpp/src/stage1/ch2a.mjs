// C++ Chapter 2, part 1: copy and move (WP-CPP-23). Predict-output keys are filled by the build (src/keys.json).
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-copy',
    lesson: {
      mentalModel: 'T b = a makes an independent copy (Java and Python alias, C++ copies). The copy constructor builds a new object, the copy assignment overwrites an existing one, and the compiler\'s versions copy members one by one, so a raw pointer is copied shallow. A class that owns a resource needs destructor, copy constructor and copy assignment together (rule of three); copy-and-swap makes assignment safe.',
      snippet: cpp`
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
      gotcha: 'Never keep the compiler\'s copy for a class that owns a raw pointer: it compiles and runs, then double-frees. Write all three of destructor, copy constructor and copy assignment, or hold members that copy themselves.',
    },
    questions: [
      po('a', 1, 'A copy is independent of its source. What does this program print?', cpp`
#include <iostream>
struct Score {
  int pts[3];
};
int main() {
  Score a = {{1, 2, 3}};
  Score b = a;
  b.pts[1] = 7;
  std::cout << a.pts[1] << ' ' << b.pts[1] << '\n';
}`, ['The array is a member, so the copy has its own array.']),
      po('b', 2, 'The static counter goes up in each copy constructor call. What is printed at the end?', cpp`
#include <iostream>
struct Dup {
  static inline int copies = 0;
  Dup() = default;
  Dup(const Dup&) { ++copies; }
};
void f(Dup) {}
void g(const Dup&) {}
int main() {
  Dup d;
  f(d);
  g(d);
  Dup e = d;
  f(e);
  std::cout << Dup::copies << '\n';
}`, ['Count the calls that take `Dup` by value and the one that initialises `e`.']),
      mcq('c', 2, 'A class owns an `int*` made with `new`, deletes it in its destructor, and declares no copy operations. What happens at `Cell b = a;`, and when both go out of scope?', [
        'It does not compile, because the class has no copy constructor',
        'b gets its own int, so the two destructors free different blocks',
        'The compiler copies the pointer, so both destructors delete the same block: undefined behaviour (a double free)',
        'b holds a null pointer, so only a frees anything',
      ], 2, ['Think about what the compiler\'s copy does to a pointer member.'],
        { checks: [{ code: cpp`
#include <iostream>
class Slot {
 public:
  explicit Slot(int v) : p_(new int(v)) {}
  bool shares(const Slot& o) const { return p_ == o.p_; }
 private:
  int* p_;
};
int main() {
  Slot a(1);
  Slot b = a;
  std::cout << a.shares(b) << '\n';
}`, output: '1' }] }),
      po('d', 3, 'Here the assignment operator takes its parameter by value and each function prints one letter. What does this program print?', cpp`
#include <iostream>
struct W {
  W() {}
  W(const W&) { std::cout << "C "; }
  W& operator=(W) { std::cout << "A "; return *this; }
};
void take(W) { std::cout << "T "; }
int main() {
  W a;
  W b;
  b = a;
  take(b);
  W c = a;
  std::cout << '\n';
}`, ['A by-value parameter is built by the copy constructor before the function body runs.']),
      sa('e', 3, 'Assignment written as `T& operator=(T o) { swap(...); return *this; }` copies first, then exchanges the guts. What is this technique called? (Three words joined by hyphens.)', ['copy-and-swap', 'copy and swap', 'copy-swap', 'the copy-and-swap idiom'], ['The copy is made when the parameter is initialised.'],
        reason('The lesson names the technique copy-and-swap; cppreference rule_of_three uses the same name for an assignment that copies into a temporary and swaps.')),
      po('f', 4, 'This struct has no copy operations of its own. What does the program print?', cpp`
#include <iostream>
#include <vector>
struct Mixed {
  std::vector<int> v;
  int* p;
};
int main() {
  int cell = 1;
  Mixed a{{1, 2}, &cell};
  Mixed b = a;
  b.v[0] = 5;
  *b.p = 9;
  std::cout << a.v[0] << ' ' << *a.p << '\n';
}`, ['The compiler copies each member with that member\'s own copy rule.']),
      fix('g', 4, 'The copy should hold the same value as the original, so the program should print 7. Which line is wrong?', cpp`
#include <iostream>
class Box {
 public:
  explicit Box(int v) : p_(new int(v)) {}
  Box(const Box& o) : p_(new int(0)) {}
  ~Box() { delete p_; }
  int get() const { return *p_; }
 private:
  int* p_;
};
int main() {
  Box a(7);
  Box b = a;
  std::cout << b.get() << '\n';
}`, [5], ['The copy constructor builds a fresh `int` but never looks at `o`.'], { line: 5, text: '  Box(const Box& o) : p_(new int(*o.p_)) {}' }, '7'),
    ],
  },

  {
    concept: 'cpp-move',
    lesson: {
      mentalModel: 'A move constructor T(T&&) steals the contents of an object that is about to be discarded and leaves it destructible; std::move is only a cast to T&& that lets a move overload be chosen, and a const source is copied. Mark moves noexcept, or a normal-build std::vector copies on growth (libc++ with exceptions off, as here, moves anyway). Prefer the rule of zero, else write all five; return locals by name, take sink parameters by value.',
      snippet: cpp`
#include <iostream>
#include <utility>
class Cell {
 public:
  explicit Cell(int v) : p_(new int(v)) {}
  Cell(Cell&& o) noexcept : p_(std::exchange(o.p_, nullptr)) {}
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
      gotcha: 'Do not read a moved-from std::string or vector expecting its old value: it is valid but unspecified. Moving a const object or an int just copies.',
    },
    questions: [
      po('a', 1, 'The move constructor takes the id and resets the source to 0. What does this program print?', cpp`
#include <iostream>
#include <utility>
class Handle {
 public:
  explicit Handle(int id) : id_(id) {}
  Handle(Handle&& o) noexcept : id_(std::exchange(o.id_, 0)) {}
  int id() const { return id_; }
 private:
  int id_;
};
int main() {
  Handle h1(5);
  Handle h2 = std::move(h1);
  std::cout << h1.id() << ' ' << h2.id() << '\n';
}`, ['`std::exchange(x, 0)` stores 0 in `x` and returns the old value.']),
      po('b', 2, 'Each constructor prints its name, and the line with `Mark()` makes a temporary. What does this program print?', cpp`
#include <iostream>
#include <utility>
struct Mark {
  Mark() {}
  Mark(const Mark&) { std::cout << "copy "; }
  Mark(Mark&&) { std::cout << "move "; }
};
int main() {
  Mark e = Mark();
  Mark f = std::move(e);
  const Mark k;
  Mark g = std::move(k);
  Mark h = f;
  std::cout << '\n';
}`, ['A temporary used to initialise a variable is built in place. A const object cannot be moved from.']),
      mcq('c', 2, 'What does `std::move(x)` do?', [
        'It casts `x` to an rvalue reference so a move operation can be chosen; it moves nothing itself',
        'It moves the contents of `x` into a new object',
        'It makes `x` const so that nobody can change it',
        'It destroys `x` straight away',
      ], 0, ['Call a function that takes `const T&` with `std::move(x)` and watch whether anything moves.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <utility>
struct Tag {
  Tag() {}
  Tag(Tag&&) { std::cout << "move "; }
};
void look(const Tag&) { std::cout << "look "; }
int main() {
  Tag a;
  look(std::move(a));
  std::cout << '\n';
}`, output: 'look' }] }),
      po('d', 3, 'This element type cannot be copied, and its move constructor is not marked `noexcept`. What does the program print?', cpp`
#include <iostream>
#include <vector>
struct Row {
  Row() {}
  Row(const Row&) = delete;
  Row(Row&&) { std::cout << "move "; }
};
int main() {
  std::vector<Row> v;
  v.reserve(1);
  v.emplace_back();
  v.emplace_back();
  std::cout << v.size() << '\n';
}`, ['When growth must relocate an element and copying is impossible, the vector moves it.']),
      sa('e', 3, 'A function takes its argument by value because it will keep it, and then moves from it once. What is such a parameter called?', ['sink', 'sink parameter', 'a sink', 'a sink parameter'], ['The data flows in and stays.'],
        reason('The lesson names a parameter taken by value so the function can keep and move from it a sink parameter (C++ Core Guidelines F.18/F.19 use the same name).')),
      po('f', 4, 'One struct declares only a destructor; the other also asks for a defaulted move constructor. What does the program print?', cpp`
#include <iostream>
#include <utility>
struct Tag {
  Tag() {}
  Tag(const Tag&) { std::cout << "copy "; }
  Tag(Tag&&) { std::cout << "move "; }
};
struct Keep { Tag t; ~Keep() {} };
struct Fixed { Tag t; Fixed() = default; Fixed(Fixed&&) = default; ~Fixed() {} };
int main() {
  Keep k;
  Keep k2 = std::move(k);
  Fixed f;
  Fixed f2 = std::move(f);
  std::cout << '\n';
}`, ['A user-declared destructor suppresses the implicit move; `= default` brings it back.']),
      fix('g', 4, 'After `b = std::move(a)` every `Res` should have been destroyed, so the program should print `0`, but it prints `1`. Which line is wrong?', cpp`
#include <iostream>
#include <utility>
int live = 0;
struct Res { Res() { ++live; } ~Res() { --live; } };
class Holder {
 public:
  Holder() : p_(new Res) {}
  Holder& operator=(Holder&& o) noexcept {
    p_ = o.p_;
    o.p_ = nullptr;
    return *this;
  }
  ~Holder() { delete p_; }
 private:
  Res* p_;
};
int main() {
  { Holder a, b; b = std::move(a); }
  std::cout << live << '\n';
}`, [9], ['What did `b` own before the assignment, and who frees it now?'], { line: 9, text: '    delete p_; p_ = o.p_;' }, '0'),
      fix('h', 4, 'The bag should move the sink argument into its vector, so the program should print `move`. Which line is wrong?', cpp`
#include <iostream>
#include <utility>
#include <vector>
struct Tag {
  Tag() {}
  Tag(const Tag&) { std::cout << "copy"; }
  Tag(Tag&&) { std::cout << "move"; }
};
struct Bag {
  std::vector<Tag> v;
  void add(Tag t) { v.push_back(t); }
};
int main() {
  Bag b;
  b.v.reserve(1);
  b.add(Tag());
  std::cout << '\n';
}`, [11], ['`t` has a name, so inside `add` it is an lvalue and `push_back` copies it.'], { line: 11, text: '  void add(Tag t) { v.push_back(std::move(t)); }' }, 'move'),
    ],
  },
];
