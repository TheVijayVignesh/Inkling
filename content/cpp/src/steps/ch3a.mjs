// C++ Chapter 3 · Polymorphism and errors, part 1: inheritance and virtual functions (WP-CPP-23). Every sample is compiled and run
// by build-stage1.mjs (-std=c++23 -fno-exceptions). Calling an overridden function through a deleted-through-base pointer is described, never run.
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-inheritance': [
    cppref('cpp/language/derived_class', 'Derived classes'),
    cppref('cpp/language/using_declaration', 'using-declarations (bringing base names back)'),
    link('Google C++ Style Guide: Inheritance', 'https://google.github.io/styleguide/cppguide.html#Inheritance'),
    cpg('rh-kind', 'C.129: distinguish implementation inheritance from interface inheritance'),
  ],
  'cpp-virtual': [
    cppref('cpp/language/virtual', 'Virtual function specifier'),
    cppref('cpp/language/abstract_class', 'Abstract classes'),
    cppref('cpp/language/dynamic_cast', 'dynamic_cast'),
    cpg('rc-dtor-virtual', 'C.35: a base class destructor should be either public and virtual, or protected and non-virtual'),
  ],
};

export default {
  // ---------------------------------------------------------------- inheritance
  'cpp-inheritance': [
    guess(
      'In what order do the messages appear?',
      cpp`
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
      ['B+ D+, then D- B-', 'D+ B+, then B- D-', 'B+ D+, then B- D-'],
      0,
      'B+ D+\nD- B-',
      'A derived object contains a base part, which must exist first: the base constructor runs before the derived one, and destruction runs in the reverse order.',
    ),
    explain(
      'Public inheritance means "is a"',
      "`class Dog : public Animal` makes `Dog` a kind of `Animal`: it contains an `Animal` part and gains its public and protected members (`protected` is reachable from derived classes, not from outside). Anywhere an `Animal&` or `Animal*` is expected, a `Dog` can be passed. Use public inheritance only for that substitutable \"is a\" relationship. Coming from Java: this is `extends`, but it is written per class with an access word, and a C++ class can have several bases.",
      cpp`
#include <iostream>
#include <string>
class Animal {
 public:
  explicit Animal(std::string n) : name_(n) {}
  const std::string& name() const { return name_; }
 protected:
  std::string name_;
};
class Dog : public Animal {
 public:
  explicit Dog(std::string n) : Animal(n) {}
  std::string bark() const { return name_ + " says woof"; }
};
void greet(const Animal& a) { std::cout << "hi " << a.name() << ' '; }
int main() {
  Dog d("Rex");
  greet(d);
  std::cout << d.bark() << '\n';
}`,
      { output: 'hi Rex Rex says woof' },
    ),
    explain(
      'Construction and destruction order',
      "A derived constructor first builds its base part (passing arguments through the initialiser list, `Base(1)`), then its own members in declaration order, then runs its body. Destruction is the exact reverse: the derived body, the members, then the base. Rule: base before members before body when building; the opposite when destroying.",
      cpp`
#include <iostream>
struct Part {
  explicit Part(const char* n) { std::cout << n << ' '; }
};
struct Base {
  explicit Base(int) { std::cout << "base "; }
  ~Base() { std::cout << "~base "; }
};
struct Derived : Base {
  Derived() : Base(1), p_("member") { std::cout << "body "; }
  ~Derived() { std::cout << "~derived "; }
  Part p_;
};
int main() { Derived d; }`,
      { output: 'base member body ~derived ~base' },
    ),
    explain(
      'Slicing, and calls follow the static type',
      "Without `virtual`, which function runs depends on the declared type of the expression, not on the object. Copying a `Dog` into an `Animal` variable keeps only the `Animal` part and throws the rest away: slicing. Even through a reference, an ordinary member function is chosen by the reference's type. Pass polymorphic objects by reference or pointer, never by value. The next lesson adds `virtual` to make the object's own type decide.",
      cpp`
#include <iostream>
#include <string>
struct Animal {
  std::string sound() const { return "..."; }
};
struct Dog : Animal {
  int tricks = 3;
  std::string sound() const { return "woof"; }
};
int main() {
  Dog d;
  Animal a = d;
  const Animal& r = d;
  std::cout << d.sound() << ' ' << a.sound() << ' ' << r.sound() << '\n';
}`,
      { output: 'woof ... ...' },
    ),
    explain(
      'Name hiding and using',
      "A function in a derived class hides every base function of the same name, even with different parameters. So `Plain` below only has `put(double)`, and `p.put(2)` converts to `double`. `using Base::put;` brings the base overloads back so overload resolution sees all of them. The same lookup rule explains many \"my base function disappeared\" errors.",
      cpp`
#include <iostream>
struct Base {
  void put(int n) { std::cout << "int" << n << ' '; }
  void put(const char* s) { std::cout << "str" << s << ' '; }
};
struct Plain : Base { void put(double d) { std::cout << "dbl" << d << ' '; } };
struct Shown : Base {
  using Base::put;
  void put(double d) { std::cout << "dbl" << d << ' '; }
};
int main() {
  Plain p;
  Shown s;
  p.put(2);
  s.put(2);
  s.put("hi");
  std::cout << '\n';
}`,
      { output: 'dbl2 int2 strhi' },
    ),
    explain(
      'Composition first',
      "Inheritance ties a derived class to its base's implementation: change the base and every derived class may break (the fragile base class problem). So ask \"is it a kind of?\" or \"does it have one?\". A `Car` has an `Engine`, so it holds one as a member and forwards calls. Reuse alone is not a reason to inherit. The Google C++ style guide says composition is often more appropriate than inheritance, and allows only public inheritance for true is-a.",
      cpp`
#include <iostream>
class Engine {
 public:
  void start() { std::cout << "vroom "; }
};
class Car {
 public:
  void start() { engine_.start(); std::cout << "go "; }
 private:
  Engine engine_;
};
int main() {
  Car c;
  c.start();
  std::cout << '\n';
}`,
      { output: 'vroom go' },
    ),
    explainErr(
      'Access defaults, final and several bases',
      "`struct` inherits publicly by default; `class` inherits privately, so the sample's conversion at line 5 fails. Always write `public`. `final` after a class name forbids deriving from it. Inside a derived class `Base::describe()` calls the base version, and `using Base::Base;` inherits its constructors. A class may list several bases, `class C : public A, public B`: bases are built in the order listed. If two bases share a common base, `C` holds two copies unless that base is inherited `virtual`. Treat multiple inheritance as reading-level: one real base plus pure interfaces is the safe shape.",
      cpp`
struct Animal {};
class Dog : Animal {};
int main() {
  Dog d;
  Animal& a = d;
}`,
      5,
      'private base',
    ),
    watch('Watch the order: `Derived d;` builds the base part first (`B+`), then runs the derived constructor (`D+`); at the end the derived destructor runs before the base one. It prints `B+ D+`, then `D- B-`.'),
    gotcha("Do not inherit just to reuse code, and do not copy a derived object into a base variable: the extra members are sliced off. Coming from Java: every method call looks virtual there; in C++ it is not unless you say so. In older code you will see deep hierarchies and `protected` data members used for sharing; prefer a small interface and private data."),
    recap(
      'Public inheritance means "is a": a derived object can be used where a base reference is expected.',
      'Base parts are built first and destroyed last; members sit between base and body.',
      'Copying a derived object into a base variable slices it; without `virtual`, the declared type picks the function.',
      'A derived name hides base overloads (`using Base::f;` restores them); prefer composition, and write `public` explicitly.',
    ),
  ],

  // ---------------------------------------------------------------- virtual
  'cpp-virtual': [
    guess(
      'What does this program print?',
      cpp`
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
      ['woof ... woof', 'woof ... ...', '... ... ...'],
      1,
      'woof ... ...',
      '`virtual` lets the actual object choose: `d` says woof through a base reference. `b` is a plain `Animal` made by slicing, so it is an `Animal` and says `...`.',
    ),
    explain(
      'virtual and override',
      "Marking a member function `virtual` makes a call through a base reference or pointer run the version of the object's real type, decided at run time. A derived class replaces it by declaring the same name, parameters and constness; write `override` after it, so the compiler checks that it really overrides something. A call by value, or on an object's own type, is not dispatched. Coming from Java: methods are virtual by default there; in C++ you opt in.",
      cpp`
#include <iostream>
struct Shape {
  virtual double area() const { return 0; }
};
struct Sq : Shape {
  explicit Sq(double s) : s_(s) {}
  double area() const override { return s_ * s_; }
  double s_;
};
struct Rect : Shape {
  Rect(double w, double h) : w_(w), h_(h) {}
  double area() const override { return w_ * h_; }
  double w_, h_;
};
void show(const Shape& s) { std::cout << s.area() << ' '; }
int main() { show(Sq(3)); show(Rect(2, 5)); std::cout << '\n'; }`,
      { output: '9 10' },
    ),
    explainErr(
      'Pure virtual functions and interfaces',
      "`= 0` makes a function pure virtual: it has no body to inherit, and derived classes must supply one. A class with a pure virtual function is abstract, so you cannot create an object of it (line 6 below), but references and pointers to it are fine. A class with only pure virtual functions and a virtual destructor is an interface, like a Java `interface`. Derived classes that override every pure function are concrete and usable.",
      cpp`
struct Shape {
  virtual double area() const = 0;
  virtual ~Shape() = default;
};
int main() {
  Shape s;
}`,
      6,
      'abstract',
    ),
    explain(
      'Virtual destructors',
      "Deleting a derived object through a base pointer, which is what a `unique_ptr<Base>` does, runs only the base destructor unless the destructor is `virtual`: undefined behaviour, not run here. The rule: a class meant to be a polymorphic base gets a public virtual destructor (`virtual ~Base() = default;` costs one vptr per object). With one, deletion runs the derived destructor first and then the base's.",
      cpp`
#include <iostream>
#include <memory>
struct Base {
  virtual ~Base() { std::cout << "~Base "; }
};
struct Derived : Base {
  ~Derived() override { std::cout << "~Derived "; }
};
int main() {
  std::unique_ptr<Base> p = std::make_unique<Derived>();
  std::cout << "bye ";
}`,
      { output: 'bye ~Derived ~Base' },
    ),
    explain(
      'What is decided at compile time',
      "Two things surprise people. Inside a constructor (or destructor) the object is only as derived as the class being built, so a virtual call there reaches that class's version, never a later override. And a default argument is filled in at compile time from the static type of the call. So `r.f()` through a `B&` runs `D::f` but with `B`'s default. Never call virtual functions from constructors, and never give an override a different default.",
      cpp`
#include <iostream>
struct B {
  B() { f(); }
  virtual void f(int x = 1) { std::cout << "B" << x << ' '; }
};
struct D : B {
  void f(int x = 2) override { std::cout << "D" << x << ' '; }
};
int main() {
  D d;
  B& r = d;
  r.f();
}`,
      { output: 'B1 D1' },
    ),
    explain(
      'dynamic_cast and RTTI',
      "`dynamic_cast<Derived*>(basePtr)` asks at run time whether the object really is a `Derived`: it gives the pointer, or `nullptr` if not. It needs a polymorphic base (one with a virtual function) and run-time type information, RTTI. The reference form, `dynamic_cast<D&>`, throws `std::bad_cast` on failure, so it is unusable with exceptions off. Casting down usually means a virtual function is missing. Google's guide says avoid RTTI outside tests, and LLVM's standard forbids RTTI and builds its own `isa<>` and `dyn_cast<>`; compilers can turn it off with `-fno-rtti`.",
      cpp`
#include <iostream>
struct Shape { virtual ~Shape() = default; };
struct Circle : Shape { int r = 2; };
struct Square : Shape {};
int main() {
  Circle c;
  Square q;
  Shape* a = &c;
  Shape* b = &q;
  Circle* x = dynamic_cast<Circle*>(a);
  Circle* y = dynamic_cast<Circle*>(b);
  std::cout << (x != nullptr) << (y != nullptr) << ' ' << x->r << '\n';
}`,
      { output: '10 2' },
    ),
    explain(
      'The vtable: the C function-pointer table, built for you',
      "In C you wrote a struct of function pointers by hand (`const char* (*sound)();` is a pointer to a function returning `const char*`) and each object pointed to its table. C++ does the same behind `virtual`: every object of a class with virtual functions carries a hidden pointer (the vptr) to a per-class table of function pointers (the vtable), and a virtual call loads that pointer, indexes the table and calls. That is why such objects are a pointer larger, and why `final` on a class or function lets the compiler skip the lookup. The layout is up to the platform's ABI, not the language.",
      cpp`
#include <iostream>
struct Ops { const char* (*sound)(); };
const char* woof() { return "woof"; }
const char* meow() { return "meow"; }
struct Pet { const Ops* ops; };
const char* speak(const Pet& p) { return p.ops->sound(); }
int main() {
  Ops dogOps{woof}, catOps{meow};
  Pet d{&dogOps}, c{&catOps};
  std::cout << speak(d) << ' ' << speak(c) << '\n';
}`,
      { output: 'woof meow' },
    ),
    watch('Watch the dispatch: `speak` knows only about `Animal`, yet the `Dog` says woof because the call goes through the object\'s real type, and the sliced copy says `...`. It prints `woof ... ...`.'),
    gotcha("Forgetting `virtual` on the base function, or writing a derived function that differs by `const` or a parameter type, silently creates a new function instead of an override; always write `override`. A base class without a virtual destructor is a bug waiting for `delete base_ptr`. In older code (before C++11) there is no `override`, so mismatches go unnoticed."),
    recap(
      '`virtual` picks the function by the object\'s real type; `override` makes the compiler check the match.',
      '`= 0` makes an abstract class (an interface when everything is pure); a polymorphic base needs a virtual destructor.',
      'Constructors see only their own class, and default arguments come from the static type.',
      '`dynamic_cast` checks a downcast at run time (pointer form gives `nullptr`); behind it, a vptr and a vtable do what a C struct of function pointers did.',
    ),
  ],
};
