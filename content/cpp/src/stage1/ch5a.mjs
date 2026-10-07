// C++ Chapter 5, part 1: function templates, class templates, auto and decltype (WP-CPP-456). Predict-output keys are filled by the build.
import { cpp, po, mcq, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-fn-templates',
    lesson: {
      mentalModel: 'A function template is a recipe: the compiler deduces T from the arguments (all of them must agree, or give T explicitly) and instantiates a real function per set of types. T by value drops const and references, T& keeps const, T&& is a forwarding reference. A plain overload beats a template on a tie. Definitions live in headers because instantiation needs the body. ADL searches the argument types\' namespaces, so use `using std::swap; swap(a, b);`.',
      snippet: cpp`
#include <iostream>
#include <string>
template <class T>
T twice(T x) { return x + x; }
int main() {
  std::cout << twice(21) << ' ' << twice(1.5) << ' ' << twice(std::string("ab")) << '\n';
}`,
      gotcha: 'Both arguments must deduce the same T: biggest(1, 2.5) fails, biggest<double>(1, 2.5) works. A template whose body is hidden in a .cpp compiles at the call and fails at link time.',
    },
    questions: [
      po('a', 1, 'A template picks the smaller of two values. What does this program print?', cpp`
#include <iostream>
template <class T>
T smaller(T a, T b) { return b < a ? b : a; }
int main() {
  std::cout << smaller(4, 7) << ' ' << smaller<double>(1, 2.5) << ' ' << smaller('x', 'b') << '\n';
}`, ['`T` is `int`, `double` and `char` in the three calls.']),
      po('b', 2, 'Three overloads compete. What does this program print?', cpp`
#include <iostream>
template <class T> const char* pick(T) { return "T"; }
template <class T> const char* pick(T*) { return "T*"; }
const char* pick(const char*) { return "cstr"; }
int main() {
  int n = 0;
  std::cout << pick(1) << ' ' << pick(&n) << ' ' << pick("hi") << '\n';
}`, ['A pointer fits `T*` better than plain `T`; a non-template wins a tie.']),
      mcq('c', 2, 'What happens when this code is compiled?\n```cpp\ntemplate <class T> T mid(T a, T b) { return (a + b) / 2; }\nint main() { return mid(7, 8L); }\n```', [
        'It compiles, and `T` becomes `long`',
        'It does not compile: `T` is deduced as `int` from one argument and `long` from the other',
        'It compiles, with a warning about the conversion',
        'It does not compile: templates cannot take literals',
      ], 1, ['`7` is an `int` and `8L` is a `long`.'],
        { checks: [{ code: cpp`
template <class T> T mid(T a, T b) { return (a + b) / 2; }
int main() { return mid(7, 8L); }`, error: { line: 2, contains: 'no matching function' } }, { code: cpp`
#include <iostream>
template <class T> T mid(T a, T b) { return (a + b) / 2; }
int main() { std::cout << mid<long>(7, 8L) << '\n'; }`, output: '7' }] }),
      po('d', 3, 'Each call prints 1 or 0, depending on the deduced `T`. What does this program print?', cpp`
#include <iostream>
#include <type_traits>
template <class T> void a(const T&) { std::cout << std::is_same_v<T, int>; }
template <class T> void b(T*) { std::cout << std::is_same_v<T, const char>; }
template <class T> void c(T&&) { std::cout << std::is_same_v<T, const int&>; }
int main() {
  const int k = 1;
  c(2);
  a(k);
  b("hi");
  c(k);
  std::cout << '\n';
}`, ['`const T&` absorbs the `const`; `T&&` with an lvalue keeps it inside `T`.']),
      mcq('e', 3, 'Does this program compile, and if so what does it print?\n```cpp\n#include <iostream>\ntemplate <class T> void show(T& x) { std::cout << x; }\nint main() { show(5); }\n```', [
        'It prints `5`',
        'It compiles with `T` deduced as `const int`',
        'It does not compile: `T` cannot be deduced from a literal',
        'It does not compile: the literal `5` is not an lvalue, so it cannot bind to `T&`',
      ], 3, ['`T` is deduced as `int`; ask whether a literal can bind to `int&`.'],
        { checks: [{ code: cpp`
#include <iostream>
template <class T> void show(T& x) { std::cout << x; }
int main() { show(5); }`, error: { line: 3, contains: 'no matching function' } }, { code: cpp`
#include <iostream>
template <class T> void show(T& x) { std::cout << x; }
int main() {
  const int five = 5;
  show(five);
}`, output: '5' }] }),
      sa('f', 3, 'What is the name of the step in which the compiler generates a real function from a template for particular types? (one word)', ['instantiation', 'instantiating', 'template instantiation', 'instantiate'], ['It happens at the call, not at the definition.'],
        reason('The lesson and cppreference function_template: a function template by itself is not a function; the compiler generates a definition for each set of arguments, called implicit instantiation.')),
      fix('g', 4, 'The generic `exchange` should use the swap written for the type, so the program should print `bank::swap 21`. It prints `21`. Which line is wrong?', cpp`
#include <iostream>
#include <utility>
namespace bank {
struct Acct { int id; };
void swap(Acct& a, Acct& b) { std::cout << "bank::swap "; std::swap(a.id, b.id); }
}
template <class T> void exchange(T& a, T& b) { std::swap(a, b); }
int main() {
  bank::Acct x{1}, y{2};
  exchange(x, y);
  std::cout << x.id << y.id << '\n';
}`, [7], ['A qualified call `std::swap` never looks in `bank`.'], { line: 7, text: 'template <class T> void exchange(T& a, T& b) { using std::swap; swap(a, b); }' }, 'bank::swap 21'),
    ],
  },

  {
    concept: 'cpp-class-templates',
    lesson: {
      mentalModel: 'A class template is a family of unrelated types, generated when used; out-of-class members repeat `template <class T>` and `Name<T>::`, and a member function is only instantiated if called. typename marks a dependent name as a type; CTAD deduces class arguments from a constructor call. Full and partial specialisation replace the template for chosen arguments. A header-only container is a class template over T* storage; CRTP is compile-time polymorphism.',
      snippet: cpp`
#include <iostream>
template <class T>
struct Box {
  T v;
  Box(T x) : v(x) {}
  T get() const { return v; }
};
int main() {
  Box<int> a(3);
  Box b(2.5);
  std::cout << a.get() + b.get() << '\n';
}`,
      gotcha: 'Stack<int> and Stack<long> are unrelated types. A dependent type needs typename; a template whose member bodies sit in a .cpp fails at link time.',
    },
    questions: [
      po('a', 1, 'A class template returns a flipped copy of itself. What does this program print?', cpp`
#include <iostream>
template <class A, class B> struct Duo {
  A a;
  B b;
  Duo<B, A> flip() const { return {b, a}; }
};
int main() {
  Duo<int, char> p{1, 'z'};
  auto q = p.flip();
  std::cout << q.a << q.b << '\n';
}`, ['`flip` swaps the two type parameters as well as the values.']),
      po('b', 2, 'Which specialisation is chosen for each type? What does this program print?', cpp`
#include <iostream>
template <class T> struct Info { static int id() { return 0; } };
template <class T> struct Info<T*> { static int id() { return 1; } };
template <> struct Info<char*> { static int id() { return 2; } };
int main() {
  std::cout << Info<int>::id() << Info<int*>::id() << Info<char*>::id() << Info<const char*>::id() << '\n';
}`, ['`const char*` is a pointer to `const char`, not the same type as `char*`.']),
      mcq('c', 2, 'What happens when this program is compiled and run?\n```cpp\n#include <iostream>\ntemplate <class T> struct W {\n  T v;\n  int len() const { return v.size(); }\n};\nint main() {\n  W<int> w{3};\n  std::cout << w.v << \'\\n\';\n}\n```', [
        'It prints `3`: `len` is never called, so it is not instantiated for `int`',
        'It does not compile: `int` has no member `size`',
        'It compiles, but fails at run time',
        'It does not link: `len` has no definition for `int`',
      ], 0, ['A member function of a class template is generated only when something uses it.'],
        { checks: [{ code: cpp`
#include <iostream>
template <class T> struct W {
  T v;
  int len() const { return v.size(); }
};
int main() {
  W<int> w{3};
  std::cout << w.v << '\n';
}`, output: '3' }, { code: cpp`
template <class T> struct W {
  T v;
  int len() const { return v.size(); }
};
int main() {
  W<int> w{3};
  return w.len();
}`, error: { line: 3, contains: 'member reference' } }] }),
      po('d', 3, 'A default argument and a deduced argument. What does this program print?', cpp`
#include <iostream>
#include <type_traits>
template <class T, class U = T> struct Duo {
  T first;
  U second;
};
int main() {
  Duo<int> a{1, 2};
  Duo b{1.5, 'c'};
  std::cout << sizeof(a.second) << sizeof(b.second) << std::is_same_v<decltype(b), Duo<double, char>> << '\n';
}`, ['`Duo<int>` means `Duo<int, int>`; `Duo b{...}` deduces both types from the values.']),
      mcq('e', 3, 'Which statement about CRTP (`struct Cat : Printable<Cat>`) is true?', [
        'Calls from the base to the derived class go through a vtable',
        'A `Printable<Cat>` and a `Printable<Dog>` can be stored in one `std::vector<Printable<Cat>>`',
        'The base can call derived members without `virtual`, because the derived type is known at compile time',
        'It only works for classes with a virtual destructor',
      ], 2, ['The derived class is a template argument of its own base.'],
        reason('cppreference CRTP: the base is a template over the derived class and static_casts *this to it, so calls bind at compile time with no virtual dispatch; Printable<Cat> and Printable<Dog> are unrelated types, so they do not share a container; no virtual functions are involved.')),
      sa('f', 3, 'What is the C++17 feature called that lets you write `std::pair p{1, \'a\'};` without the template arguments? (Give the name or its four-letter abbreviation.)', ['ctad', 'class template argument deduction', 'class template argument deduction (ctad)'], ['The compiler deduces the arguments from the constructor call.'],
        reason('cppreference class_template_argument_deduction: since C++17 the arguments of a class template may be deduced from the initialiser; the lesson names it CTAD.')),
      fix('g', 4, 'The function should print the last element, `9`. It does not compile. Which line is wrong?', cpp`
#include <iostream>
#include <vector>
template <class C>
auto last(const C& c) {
  C::const_iterator it = c.end();
  return *--it;
}
int main() {
  std::cout << last(std::vector<int>{4, 9}) << '\n';
}`, [5], ['`C::const_iterator` depends on `C`.'], { line: 5, text: '  typename C::const_iterator it = c.end();' }, '9'),
    ],
  },

  {
    concept: 'cpp-deduction',
    lesson: {
      mentalModel: 'auto follows template deduction: it drops references and top-level const (auto& keeps const, auto&& forwards), and `auto x = {..}` is an initializer_list. decltype(x) is the declared type; decltype((x)) and any lvalue expression give a reference. A function returning auto copies; decltype(auto) returns exactly what the expression is; `-> decltype(..)` is the older trailing form. auto keeps proxies such as vector<bool>::reference. A deduced T&& is a forwarding reference, and std::forward<T>(x) passes on whether the caller gave an lvalue or an rvalue.',
      snippet: cpp`
#include <initializer_list>
#include <iostream>
int main() {
  auto x = {1, 2, 3};
  auto y{4};
  std::cout << x.size() << ' ' << y << '\n';
}`,
      gotcha: '`auto` copies, so use `const auto&` to look at a big element. `auto x = {1}` is a list, not an int. auto on a vector<bool> element keeps a proxy that tracks the vector.',
    },
    questions: [
      po('a', 1, 'Types follow the initialiser. What does this program print?', cpp`
#include <iostream>
int main() {
  auto a = 5 / 2;
  auto b = 5 / 2.0;
  auto c = 'x' + 1;
  auto d = 3.0f * 2;
  std::cout << a << ' ' << b << ' ' << c << ' ' << sizeof(d) << '\n';
}`, ['`\'x\' + 1` is an `int` (the code of x is 120); `3.0f` is a `float`, which has 4 bytes.']),
      po('b', 2, 'Each comparison prints 1 or 0. What does this program print?', cpp`
#include <iostream>
#include <type_traits>
int main() {
  const int c = 1;
  int n = 2;
  auto a = c;
  auto& b = c;
  auto* p = &n;
  auto&& f = n;
  std::cout << std::is_same_v<decltype(a), const int> << std::is_same_v<decltype(b), int&>;
  std::cout << std::is_same_v<decltype(p), int*> << std::is_same_v<decltype(f), int&> << '\n';
}`, ['`auto a = c` drops the `const`, but `auto& b = c` keeps it.']),
      mcq('c', 2, 'With `const std::string& get();`, what is the type of `x` in `auto x = get();`?', [
        '`const std::string&`',
        '`std::string&`',
        '`const std::string`',
        '`std::string`',
      ], 3, ['`auto` drops the reference, then the top-level `const`.'],
        { checks: [{ code: cpp`
#include <iostream>
#include <string>
#include <type_traits>
const std::string& get() { static const std::string s = "v"; return s; }
int main() {
  auto x = get();
  x += "!";
  std::cout << std::is_same_v<decltype(x), std::string> << x << '\n';
}`, output: '1v!' }] }),
      po('d', 3, 'Parentheses change what `decltype` reports. What does this program print?', cpp`
#include <iostream>
#include <type_traits>
int main() {
  int n = 0;
  std::cout << std::is_same_v<decltype(n), int> << std::is_same_v<decltype((n)), int>;
  std::cout << std::is_same_v<decltype(n + n), int> << std::is_same_v<decltype(*(&n)), int&> << '\n';
}`, ['An lvalue expression in `decltype` gives a reference; `decltype(name)` gives the declared type.']),
      sa('e', 3, 'What is the type of `p` in `auto p = {1, 2, 3};`? (Give the full type name.)', ['std::initializer_list<int>', 'initializer_list<int>', 'std::initializer_list < int >'], ['A braced list after `=` is not an array.'],
        { checks: [{ code: cpp`
#include <initializer_list>
#include <iostream>
#include <type_traits>
int main() {
  auto p = {1, 2, 3};
  std::cout << std::is_same_v<decltype(p), std::initializer_list<int>> << '\n';
}`, output: '1' }] }),
      po('f', 4, 'A `vector<bool>` hands out proxies. What does this program print?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<bool> flags{false, false, true};
  auto f = flags[0];
  bool g = flags[2];
  flags[0] = true;
  flags[2] = false;
  std::cout << f << g << flags[2] << '\n';
}`, ['`auto` keeps the proxy, which reads the bit when it is used, not when it was created.']),
      po('g', 4, 'A wrapper forwards its argument to an overloaded constructor. What does this program print?', cpp`
#include <iostream>
#include <string>
#include <utility>
struct Msg {
  Msg(const std::string&) { std::cout << "copy "; }
  Msg(std::string&&) { std::cout << "move "; }
};
template <class T> Msg wrap(T&& s) { return Msg(std::forward<T>(s)); }
int main() {
  std::string a = "x";
  wrap(a);
  wrap(std::string("y"));
  wrap("z");
  std::cout << '\n';
}`, ['`forward` keeps lvalues as lvalues; a string literal is converted to a temporary `std::string`.']),
    ],
  },
];
