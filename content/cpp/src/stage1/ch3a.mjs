// C++ Chapter 3, part 1: inheritance and virtual functions (WP-CPP-23). Predict-output keys are filled by the build (src/keys.json).
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-inheritance',
    lesson: {
      mentalModel: 'Public inheritance means "is a": a derived object can be used where a base reference is expected. Base parts are built first and destroyed last. Copying a derived object into a base variable slices it, and without virtual the declared type picks the function; a derived name hides base overloads (using Base::f restores them). Prefer composition, and write public explicitly.',
      snippet: cpp`
#include <iostream>
struct Base {
  Base() { std::cout << "B+ "; }
  ~Base() { std::cout << "B- "; }
};
struct Derived : Base {
  Derived() { std::cout << "D+ "; }
  ~Derived() { std::cout << "D- "; }
};
int main() {
  Derived d;
  std::cout << '\n';
}`,
      gotcha: 'Do not inherit just to reuse code, and do not copy a derived object into a base variable: the extra members are sliced off. Prefer a member (composition) unless the new class really is a kind of the old one.',
    },
    questions: [
      po('a', 1, 'Three classes are stacked on each other. What does this program print?', cpp`
#include <iostream>
struct A {
  A() { std::cout << "A "; }
  ~A() { std::cout << "~A "; }
};
struct B : A {
  B() { std::cout << "B "; }
  ~B() { std::cout << "~B "; }
};
struct C : B {
  C() { std::cout << "C "; }
  ~C() { std::cout << "~C "; }
};
int main() {
  C c;
  std::cout << "| ";
}`, ['Construction goes from the most basic class up; destruction is the exact reverse.']),
      mcq('b', 2, 'For which pair is public inheritance the right design?', [
        '`class Square : public Shape`',
        '`class Car : public Engine`',
        '`class Stack : public std::vector<int>` (to reuse its storage)',
        '`class Logger : public File` (to reuse its write function)',
      ], 0, ['Public inheritance needs the substitution test: can a derived object be used wherever the base is expected, and is it a kind of that base?'],
        reason('The lesson, the Google C++ style guide (Inheritance: limit it to is-a, composition is often more appropriate) and C++ Core Guidelines C.120 say public inheritance models is-a; a car has an engine, and reusing storage or a function is composition.')),
      po('c', 2, 'Neither function is `virtual`. What does this program print?', cpp`
#include <iostream>
struct Shape {
  int sides() const { return 0; }
};
struct Tri : Shape {
  int sides() const { return 3; }
};
int byValue(Shape s) { return s.sides(); }
int byRef(const Shape& s) { return s.sides(); }
int main() {
  Tri t;
  std::cout << t.sides() << ' ' << byValue(t) << ' ' << byRef(t) << '\n';
}`, ['In both helper functions the parameter type is `Shape`.']),
      mcq('d', 3, 'What happens when this program is compiled?\n```cpp\nstruct A { void hi() {} };\nclass B : A {};\nint main() {\n  B b;\n  b.hi();\n}\n```', [
        'It compiles and runs',
        'It does not compile: `class` inherits privately by default, so `hi` is not accessible through `B`',
        'It does not compile: `A` has no member called `hi`',
        'It compiles, with a warning about the missing `public`',
      ], 1, ['Compare the default access of `struct` and `class` bases.'],
        { checks: [{ code: cpp`
struct A { void hi() {} };
class B : A {};
int main() {
  B b;
  b.hi();
}`, error: { line: 5, contains: 'private' } }, { code: cpp`
#include <iostream>
struct A { void hi() { std::cout << "hi\n"; } };
struct B : A {};
int main() {
  B b;
  b.hi();
}`, output: 'hi' }] }),
      sa('e', 3, 'When a `Dog` is copied into a variable of its base type `Animal`, the `Dog`-only members are lost. What is this called?', ['slicing', 'object slicing', 'the slicing problem'], ['The derived part is cut off.'],
        reason('The lesson names copying a derived object into a base variable slicing; cppreference derived_class describes the by-value copy keeping only the base subobject.')),
      fix('f', 4, 'The call `d.put("hi")` should work next to `d.put(2)`, so the program should print `int2 strhi`. It does not compile. Which line is wrong?', cpp`
#include <iostream>
struct Base {
  void put(int n) { std::cout << "int" << n << ' '; }
  void put(const char* s) { std::cout << "str" << s << ' '; }
};
struct Derived : Base { void put(double d) { std::cout << "dbl" << d << ' '; } };
int main() {
  Derived d;
  d.put(2);
  d.put("hi");
}`, [6], ['`Derived::put` hides every `put` of `Base`.'], { line: 6, text: 'struct Derived : Base { using Base::put; void put(double d) { std::cout << "dbl" << d << \' \'; } };' }, 'int2 strhi'),
    ],
  },

  {
    concept: 'cpp-virtual',
    lesson: {
      mentalModel: 'virtual picks the function by the object\'s real type, and override makes the compiler check the match. = 0 makes an abstract class (an interface when everything is pure), and a polymorphic base needs a virtual destructor. Constructors see only their own class, default arguments come from the static type, dynamic_cast checks a downcast at run time, and a vptr plus vtable do what a C struct of function pointers did.',
      snippet: cpp`
#include <iostream>
struct Animal {
  virtual const char* sound() const { return "..."; }
};
struct Dog : Animal {
  const char* sound() const override { return "woof"; }
};
void speak(const Animal& a) { std::cout << a.sound() << ' '; }
int main() {
  Dog d;
  Animal a;
  speak(d);
  speak(a);
  Animal b = d;
  speak(b);
  std::cout << '\n';
}`,
      gotcha: 'Always write override: a derived function that differs by const or a parameter type silently creates a new function instead of an override. A polymorphic base needs a virtual destructor.',
    },
    questions: [
      po('a', 1, 'Only one function is `virtual`. What does this program print?', cpp`
#include <iostream>
struct V {
  virtual int wheels() const { return 0; }
  int doors() const { return 0; }
};
struct Car : V {
  int wheels() const override { return 4; }
  int doors() const { return 5; }
};
int main() {
  Car c;
  const V& r = c;
  V v = c;
  std::cout << r.wheels() << ' ' << r.doors() << ' ' << v.wheels() << '\n';
}`, ['`v` is a plain `V` made by slicing.']),
      po('b', 2, 'The base destructor is `virtual`. What does this program print?', cpp`
#include <iostream>
#include <memory>
struct Base {
  virtual ~Base() { std::cout << "~Base "; }
};
struct Mid : Base {
  ~Mid() override { std::cout << "~Mid "; }
};
struct Leaf : Mid {
  ~Leaf() override { std::cout << "~Leaf "; }
};
int main() {
  std::unique_ptr<Base> p = std::make_unique<Leaf>();
  std::cout << "start ";
  p.reset();
  std::cout << "end\n";
}`, ['`reset()` deletes the object through a `Base` pointer; derived destructors run before base ones.']),
      mcq('c', 2, 'The base class declares `virtual void f(int)`. What does the compiler do with this derived class?\n```cpp\nstruct B { virtual void f(int) {} };\nstruct D : B {\n  void f(long) override {}\n};\n```', [
        'It compiles and `D::f` overrides `B::f`',
        'It compiles; `D::f` is a new function that hides `B::f`',
        'It compiles with a warning only',
        'It does not compile: `f` is marked `override` but overrides no base function',
      ], 3, ['`override` is a request for the compiler to check; the parameter types differ.'],
        { checks: [{ code: cpp`
struct B { virtual void f(int) {} };
struct D : B {
  void f(long) override {}
};
int main() {}`, error: { line: 3, contains: 'override' } }] }),
      po('d', 3, 'The destructor and constructor of `Base` both call a virtual function. What does this program print?', cpp`
#include <iostream>
struct Base {
  Base() { show(); }
  virtual ~Base() { show(); }
  virtual void show() const { std::cout << "B "; }
};
struct Derived : Base {
  void show() const override { std::cout << "D "; }
};
int main() {
  {
    Derived d;
    d.show();
  }
  std::cout << '\n';
}`, ['While `Base` is being built or destroyed, the object is only a `Base`.']),
      sa('e', 3, 'The hidden per-class table of function pointers that a virtual call goes through has a short name. What is it?', ['vtable', 'virtual table', 'v-table', 'vtbl', 'the vtable', 'virtual function table'], ['Each object carries a pointer to it, the vptr.'],
        reason('The lesson explains that each polymorphic object holds a vptr to its class\'s vtable; the C struct of function pointers in the sample does the same thing by hand.')),
      po('f', 4, 'A container of base pointers is searched with `dynamic_cast`. What does this program print?', cpp`
#include <iostream>
#include <memory>
#include <vector>
struct Shape { virtual ~Shape() = default; };
struct Circle : Shape {};
struct Square : Shape {};
int main() {
  std::vector<std::unique_ptr<Shape>> v;
  v.push_back(std::make_unique<Circle>());
  v.push_back(std::make_unique<Square>());
  v.push_back(std::make_unique<Circle>());
  int circles = 0;
  for (const auto& p : v)
    if (dynamic_cast<Circle*>(p.get())) ++circles;
  std::cout << circles << ' ' << v.size() << '\n';
}`, ['The pointer form of `dynamic_cast` gives `nullptr` for a `Square`.']),
      fix('g', 4, 'The area should come from `Sq`, so the program should print 9. Which line is wrong?', cpp`
#include <iostream>
struct Shape {
  double area() const { return 0; }
};
struct Sq : Shape {
  explicit Sq(double s) : s_(s) {}
  double area() const { return s_ * s_; }
  double s_;
};
void show(const Shape& s) { std::cout << s.area() << '\n'; }
int main() {
  Sq q(3);
  show(q);
}`, [3], ['`show` only knows `Shape`; the call is resolved by the static type unless the function is `virtual`.'], { line: 3, text: '  virtual double area() const { return 0; }' }, '9'),
      fix('h', 4, 'The circle should draw itself through the base reference, so the program should print `circle`. It prints `base`. Which line is wrong?', cpp`
#include <iostream>
struct Base {
  virtual void draw() const { std::cout << "base\n"; }
};
struct Circle : Base {
  void draw() { std::cout << "circle\n"; }
};
void render(const Base& b) { b.draw(); }
int main() {
  Circle c;
  render(c);
}`, [6], ['`draw() const` and `draw()` are different functions.'], { line: 6, text: '  void draw() const override { std::cout << "circle\\n"; }' }, 'circle'),
    ],
  },
];
