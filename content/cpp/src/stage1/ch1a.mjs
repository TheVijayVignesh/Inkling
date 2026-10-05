// C++ Chapter 1, part 1: classes, const, RAII (WP-CPP-01). Predict-output keys are filled by the build (src/keys.json).
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-classes',
    lesson: {
      mentalModel: 'A class keeps its data private and exposes member functions; struct is a class whose default is public. The constructor builds members through the initialiser list, in declaration order. A one-argument constructor should be explicit, static members belong to the class, and = default / = delete keep or remove special functions.',
      snippet: cpp`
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
      gotcha: 'Set members in the initialiser list, not by assignment in the body: const and reference members cannot be assigned, and the list order is ignored in favour of declaration order.',
    },
    questions: [
      po('a', 1, 'Member functions read and write the private members. What does this program print?', cpp`
#include <iostream>
class Account {
 public:
  Account(int start) : balance_(start) {}
  void deposit(int n) { balance_ += n; }
  void withdraw(int n) { if (n <= balance_) balance_ -= n; }
  int balance() { return balance_; }
 private:
  int balance_;
};
int main() {
  Account a(50);
  a.deposit(20);
  a.withdraw(100);
  a.withdraw(30);
  std::cout << a.balance() << '\n';
}`, ['The first `withdraw` asks for more than the balance holds.']),
      po('b', 2, 'A constructor can override a default member value. What does this program print?', cpp`
#include <iostream>
class Slot {
 public:
  Slot() {}
  Slot(int n) : n_(n) {}
  Slot(int a, int b) : n_(a + b) {}
  int n() { return n_; }
 private:
  int n_ = 1;
};
int main() {
  std::cout << Slot().n() << Slot(4).n() << Slot(2, 3).n() << '\n';
}`, ['`Slot()` mentions no member, so `n_` keeps its starting value.']),
      mcq('c', 2, 'What is the difference between a `struct` and a `class` in C++?', [
        'A struct cannot have member functions',
        'A class cannot be copied',
        'The default access: public for a struct, private for a class',
        'A struct lives on the stack and a class on the heap',
      ], 2, ['Try writing the same members in both and see which one lets `x.value` compile.'],
        { checks: [
          { code: cpp`
#include <iostream>
struct S {
  int value = 3;
  int twice() { return 2 * value; }
};
int main() {
  S s;
  std::cout << s.value << s.twice() << '\n';
}`, output: '36' },
          { code: cpp`
class C {
  int value = 3;
};
int main() {
  C c;
  return c.value;
}`, error: { line: 6, contains: 'private' } },
        ] }),
      po('d', 3, 'The members are built in the order they are declared. The compiler warns about the mismatch; the output is still defined. What does this program print?', cpp`
#include <iostream>
struct Tag {
  Tag(const char* n) { std::cout << n << ' '; }
};
class Two {
 public:
  Two() : first_("first"), second_("second") {}
 private:
  Tag second_;
  Tag first_;
};
int main() {
  Two t;
  std::cout << '\n';
}`, ['Look at the order of the two declarations, not of the list.'], { allowWarnings: true }),
      mcq('e', 3, 'What does `explicit` on a one-argument constructor do?', [
        'It makes the constructor private',
        'It makes the constructor run at compile time',
        'It lets the constructor be called with no arguments',
        'It stops the compiler from using the constructor for implicit conversions',
      ], 3, ['Think about passing a `double` to a function that takes a class.'],
        { checks: [{ code: cpp`
class Cm {
 public:
  explicit Cm(int v) : v_(v) {}
 private:
  int v_;
};
void use(Cm) {}
int main() {
  use(5);
}`, error: { line: 9, contains: 'no matching function' } }] }),
      sa('f', 3, 'Which keyword declares a data member that exists once for the whole class instead of once per object?', ['static', 'the static keyword'], ['It is also used for functions that have no `this`.'],
        { checks: [{ code: cpp`
#include <iostream>
class Visit {
 public:
  Visit() { ++seen_; }
  static int seen() { return seen_; }
 private:
  static inline int seen_ = 0;
};
int main() {
  Visit a, b;
  std::cout << Visit::seen() << '\n';
}`, output: '2' }] }),
      fix('g', 4, 'The program should print 7, but it does not compile. Which line is wrong?', cpp`
#include <iostream>
class Item {
 public:
  Item(int id) { id_ = id; }
  int id() { return id_; }
 private:
  const int id_;
};
int main() {
  Item it(7);
  std::cout << it.id() << '\n';
}`, [4], ['A `const` member cannot be assigned; it must be built.'], { line: 4, text: '  Item(int id) : id_(id) {}' }, '7'),
      fix('h', 4, 'Each ticket should get a number one higher than the last, so the program should print `1 2`. Which line is wrong?', cpp`
#include <iostream>
class Ticket {
 public:
  Ticket() : id_(++last_) {}
  int id() { return id_; }
 private:
  int last_ = 0;
  int id_;
};
int main() {
  Ticket a;
  Ticket b;
  std::cout << a.id() << ' ' << b.id() << '\n';
}`, [7], ['Each object has its own `last_`, so each starts counting from 0.'], { line: 7, text: '  static inline int last_ = 0;' }, '1 2'),
    ],
  },

  {
    concept: 'cpp-const',
    lesson: {
      mentalModel: 'const after a member function promises it does not change the object, and const objects can call only those functions. Read pointer declarations right to left: const T* freezes the data, T* const freezes the pointer. Const and non-const overloads can coexist, mutable is for hidden bookkeeping, and const spreads upward from the getters.',
      snippet: cpp`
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
      gotcha: 'const_cast on an object that was created const, followed by a write, is undefined behaviour; fix the missing const instead of casting it away.',
    },
    questions: [
      po('a', 1, 'A const object can call const member functions. What does this program print?', cpp`
#include <iostream>
class Dial {
 public:
  Dial(int v) : v_(v) {}
  int read() const { return v_; }
 private:
  int v_;
};
int main() {
  const Dial d(8);
  const Dial e = d;
  std::cout << d.read() + e.read() << '\n';
}`, ['`e` is a copy of `d`.']),
      po('b', 2, 'A mutable member may change inside a const function. What does this program print?', cpp`
#include <iostream>
class Probe {
 public:
  int look() const { return ++hits_; }
 private:
  mutable int hits_ = 0;
};
int main() {
  Probe p;
  const Probe& r = p;
  r.look();
  r.look();
  std::cout << r.look() << '\n';
}`, ['Count the calls: the third one returns the new value.']),
      mcq('c', 2, 'What does `int* const q = &a;` mean?', [
        '`*q` cannot be assigned',
        '`q` can be pointed at another variable',
        'It is the same type as `const int* q`',
        '`q` cannot be repointed, but `*q` can be assigned',
      ], 3, ['Read the declaration from right to left: "q is a const ...".'],
        { checks: [
          { code: cpp`
#include <iostream>
int main() {
  int a = 1;
  int* const q = &a;
  *q = 9;
  std::cout << a << '\n';
}`, output: '9' },
          { code: cpp`
int main() {
  int a = 1, b = 2;
  int* const q = &a;
  q = &b;
}`, error: { line: 4, contains: 'const' } },
        ] }),
      mcq('d', 3, 'Does this file, which calls `toggle` through a const reference, compile? Pick the best verdict.', [
        'Yes, and toggle changes base',
        'No: toggle is not const, so it cannot be called through a const reference',
        'Yes, with a warning',
        'Yes, but toggle changes a copy',
      ], 1, ['What kind of reference is `l`?'],
        { checks: [{ code: cpp`
class Lamp {
 public:
  void toggle() { on_ = !on_; }
  bool on() const { return on_; }
 private:
  bool on_ = false;
};
int main() {
  Lamp base;
  const Lamp& l = base;
  l.toggle();
}`, error: { line: 11, contains: 'not marked const' } }] }, cpp`
Lamp base;
const Lamp& l = base;
l.toggle();`),
      mcq('e', 3, 'Which getter returns a member `std::string name_` without copying it and can be called on a const object?', [
        '`const std::string& name() const`',
        '`std::string& name()`',
        '`const std::string& name()`',
        '`std::string name() const`',
      ], 0, ['It needs two `const`s: one for what is returned, one for the function.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <string>
class User {
 public:
  explicit User(std::string n) : name_(n) {}
  const std::string& name() const { return name_; }
 private:
  std::string name_;
};
int main() {
  const User u("ada");
  std::cout << u.name() << '\n';
}`, output: 'ada' }] }),
      fix('f', 4, 'The program should print 2, but it does not compile. Which line is wrong?', cpp`
#include <iostream>
class Bag {
 public:
  void add() { ++n_; }
  int size() { return n_; }
 private:
  int n_ = 0;
};
void show(const Bag& b) {
  std::cout << b.size() << '\n';
}
int main() {
  Bag b;
  b.add();
  b.add();
  show(b);
}`, [5], ['`show` promises not to change its argument, so it may only call const functions.'], { line: 5, text: '  int size() const { return n_; }' }, '2'),
    ],
  },

  {
    concept: 'cpp-raii',
    lesson: {
      mentalModel: 'A destructor runs automatically when an object goes out of scope, on every exit path, in reverse order of creation. RAII ties a resource to an object: the constructor acquires it and the destructor releases it, so cleanup cannot be forgotten; guards, owning classes and standard types all use this pattern.',
      snippet: cpp`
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
      gotcha: 'An object made with new is not destroyed at the end of a scope: its destructor runs only when you delete it. Use RAII types instead of calling new and delete in application code.',
    },
    questions: [
      po('a', 1, 'Members are destroyed in the reverse of the order they were built. What does this program print?', cpp`
#include <iostream>
struct Noisy {
  const char* name;
  explicit Noisy(const char* n) : name(n) { std::cout << '+' << name << ' '; }
  ~Noisy() { std::cout << '-' << name << ' '; }
};
struct Pair {
  Noisy first;
  Noisy second;
  Pair() : first("f"), second("s") {}
};
int main() {
  Pair p;
  std::cout << "mid ";
}`, ['The destructor of `Pair` runs first, then its members are destroyed.']),
      po('b', 2, 'The destructor runs on every way out of a function. What does this program print?', cpp`
#include <iostream>
struct Noisy {
  const char* name;
  explicit Noisy(const char* n) : name(n) { std::cout << '+' << name << ' '; }
  ~Noisy() { std::cout << '-' << name << ' '; }
};
void visit(int n) {
  Noisy t("t");
  if (n == 1) return;
  std::cout << "body ";
}
int main() {
  visit(1);
  visit(2);
}`, ['Each call builds and destroys its own `t`.']),
      mcq('c', 2, 'Three local objects `a`, `b`, `c` are declared in this order in one scope. In which order are their destructors run when the scope ends?', [
        '`c`, then `b`, then `a`',
        '`a`, then `b`, then `c`',
        'The order the compiler picks',
        'Only `c`, the last one declared',
      ], 0, ['Think of a stack: the last thing built is the first released.'],
        { checks: [{ code: cpp`
#include <iostream>
struct N {
  char id;
  explicit N(char c) : id(c) {}
  ~N() { std::cout << id; }
};
int main() {
  N a('a');
  N b('b');
  N c('c');
}`, output: 'cba' }] }),
      po('d', 3, 'A temporary is destroyed at the end of the statement that made it. What does this program print?', cpp`
#include <iostream>
struct Noisy {
  const char* name;
  explicit Noisy(const char* n) : name(n) { std::cout << '+' << name << ' '; }
  ~Noisy() { std::cout << '-' << name << ' '; }
};
int main() {
  Noisy("t");
  std::cout << "next ";
  Noisy g("g");
  std::cout << "end ";
}`, ['The first line makes a nameless object and ends with a semicolon.']),
      sa('e', 3, 'How many times does the destructor of `N` run in this program? Answer with a number.', ['3'], ['The object is declared inside the loop body.'],
        { checks: [{ code: cpp`
#include <iostream>
struct N {
  N() {}
  ~N() { std::cout << '-'; }
};
int main() {
  for (int i = 0; i < 3; i++) {
    N n;
  }
  std::cout << '\n';
}`, output: '---' }] }, 'number', cpp`
struct N {
  N() {}
  ~N() { std::cout << '-'; }
};
int main() {
  for (int i = 0; i < 3; i++) {
    N n;
  }
}`),
      fix('f', 4, 'A `Slot` counts how many are held. After the block ends the program should print 0, but it prints 1. Which line is wrong?', cpp`
#include <iostream>
class Slot {
 public:
  Slot() { ++held; }
  ~Slot() {}
  static inline int held = 0;
};
int main() {
  {
    Slot s;
  }
  std::cout << Slot::held << '\n';
}`, [5], ['The constructor takes one; what should the destructor do?'], { line: 5, text: '  ~Slot() { --held; }' }, '0'),
      fix('g', 4, 'The guard should print `enter work`, `doing`, `leave` in that order, but `leave` comes too early. Which line is wrong?', cpp`
#include <iostream>
struct Section {
  explicit Section(const char* n) { std::cout << "enter " << n << '\n'; }
  ~Section() { std::cout << "leave\n"; }
};
void work() {
  Section("work");
  std::cout << "doing\n";
}
int main() { work(); }`, [7], ['A nameless object lives only until the end of its statement.'], { line: 7, text: '  Section s("work");' }, 'enter work\ndoing\nleave'),
    ],
  },
];
