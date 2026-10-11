// C++ Chapter 5, part 1: function templates, class templates and deduction (WP-CPP-456). Every sample is compiled and run
// by build-stage1.mjs (-std=c++23 -fno-exceptions).
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-fn-templates': [
    cppref('cpp/language/function_template', 'Function templates'),
    cppref('cpp/language/template_argument_deduction', 'Template argument deduction'),
    cppref('cpp/language/adl', 'Argument-dependent lookup'),
    cpg('t1-use-templates-to-raise-the-level-of-abstraction-of-code', 'T.1: use templates to raise the level of abstraction of code'),
  ],
  'cpp-class-templates': [
    cppref('cpp/language/class_template', 'Class templates'),
    cppref('cpp/language/dependent_name', 'Dependent names (typename)'),
    cppref('cpp/language/class_template_argument_deduction', 'Class template argument deduction'),
    cppref('cpp/language/crtp', 'Curiously recurring template pattern'),
  ],
  'cpp-deduction': [
    cppref('cpp/language/auto', 'Placeholder type specifiers (auto)'),
    cppref('cpp/language/decltype', 'decltype specifier'),
    cppref('cpp/container/vector_bool', 'std::vector<bool> (proxy reference)'),
    cppref('cpp/utility/forward', 'std::forward'),
  ],
};

export default {
  // ---------------------------------------------------------------- function templates
  'cpp-fn-templates': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
#include <string>
template <class T>
T twice(T x) { return x + x; }
int main() {
  std::cout << twice(21) << ' ' << twice(1.5) << ' ' << twice(std::string("ab")) << '\n';
}`,
      ['42 3 abab', '42 3 ab', 'It does not compile: three different argument types'],
      0,
      '42 3 abab',
      'One template, three functions: the compiler builds `twice<int>`, `twice<double>` and `twice<std::string>`, and `+` means addition or concatenation depending on the type.',
    ),
    explain(
      'A function template is a recipe',
      "`template <typename T>` before a function makes `T` a placeholder for a type. Nothing is generated until you call it: the compiler deduces `T` from the arguments and writes a real function for that type (instantiation). `typename` and `class` mean the same here. Coming from C: this replaces macros like `MAX(a, b)`, which evaluate an argument twice and have no types. Coming from Java: not generics with erasure; each type gets its own compiled function.",
      cpp`
#include <iostream>
template <typename T>
T biggest(T a, T b) { return a > b ? a : b; }
int main() {
  std::cout << biggest(3, 9) << ' ' << biggest(2.5, 1.5) << ' ' << biggest<double>(1, 2.5) << '\n';
}`,
      { output: '9 2.5 2.5' },
    ),
    explainErr(
      'Deduction must agree, and errors appear at the call',
      "Each argument votes for `T`. In `biggest(1, 2.5)` the first says `int` and the second `double`, so deduction fails and the call at line 3 does not compile; the error names the template and ends with notes such as \"deduced conflicting types for parameter 'T'\". Fix it with an explicit argument, `biggest<double>(1, 2.5)`. Templates are checked when used, so read the first error line and the \"required from here\" or note lines that point at your call.",
      cpp`
template <typename T>
T biggest(T a, T b) { return a > b ? a : b; }
int main() {
  return biggest(1, 2.5);
}`,
      4,
      'no matching function',
    ),
    explain(
      'How T is deduced from T, T& and T&&',
      "The parameter's shape decides what `T` becomes. `T x` (by value) drops `const` and references, so a `const int` argument gives `T = int`. `T& x` keeps `const`: `T = const int`. `T&& x` is a forwarding reference: an lvalue argument gives `T = int&`, an rvalue gives `T = int`. Below, each line prints 1 when `T` came out as shown. `const T&` also gives `T` without `const`. Arrays decay to pointers for by-value parameters; a string literal is a `const char[3]`, so `T*` given `\"hi\"` gives `T = const char`.",
      cpp`
#include <iostream>
#include <type_traits>
template <class T> void f(T) { std::cout << std::is_same_v<T, int>; }
template <class T> void g(T&) { std::cout << std::is_same_v<T, const int>; }
template <class T> void h(T&&) { std::cout << std::is_same_v<T, int&>; }
int main() {
  const int c = 1;
  int i = 2;
  f(c);
  g(c);
  h(i);
  h(3);
  std::cout << '\n';
}`,
      { output: '1110' },
    ),
    explain(
      'Explicit, default and non-type arguments; overloads',
      "You may give arguments yourself: `times<int, 3>(4)`. A parameter can have a default (`class T = int`) and may be a value instead of a type (`int N`). A plain function beats a template when both match equally well, and `kind<>(1)` forces the template. Function templates cannot be partially specialised; add an overload instead. Before C++20 you would write `template <class T>` and nothing more; today an `auto` parameter is a shorthand for the same thing.",
      cpp`
#include <iostream>
template <class T> const char* kind(T) { return "generic"; }
const char* kind(int) { return "int"; }
template <class T, int N> T times(T x) { return x * N; }
int main() {
  std::cout << kind(1) << ' ' << kind(1.5) << ' ' << kind<>(1) << ' ';
  std::cout << times<int, 3>(4) << '\n';
}`,
      { output: 'int generic generic 12' },
    ),
    explainErr(
      'Why templates live in headers',
      "A template is a recipe, not code. To instantiate it the compiler needs the full body in the file that uses it, so templates are defined in headers; every file that uses one gets its own copy and the linker keeps one. If you declare a template but hide its body in another `.cpp`, callers compile and the link fails with \"undefined symbol\", as here. Escape hatch: explicit instantiation in the `.cpp`, `template int twice<int>(int);`, and `extern template` in headers.",
      cpp`
template <class T> T twice(T x);
int main() {
  return twice(21);
}`,
      0,
      'undefined symbol',
    ),
    explain(
      'ADL and the swap idiom',
      "An unqualified call also searches the namespaces of the argument types: argument-dependent lookup (ADL). That is how `std::cout << p` finds an `operator<<` next to `p`'s type, and why generic code writes `using std::swap; swap(a, b);`: a `swap` in the type's namespace wins, `std::swap` is the fallback. Qualified `std::swap(a, b)` switches ADL off. In a template, ordinary lookup of a dependent call sees only names visible at the template's definition (two-phase lookup); ADL also looks at the point of use.",
      cpp`
#include <iostream>
#include <utility>
namespace geo {
struct V { int x; };
void swap(V& a, V& b) { std::cout << "geo::swap "; std::swap(a.x, b.x); }
}
template <class T> void my_swap(T& a, T& b) { using std::swap; swap(a, b); }
int main() {
  geo::V a{1}, b{2};
  my_swap(a, b);
  int i = 1, j = 2;
  my_swap(i, j);
  std::cout << a.x << i << '\n';
}`,
      { output: 'geo::swap 22' },
    ),
    watch('Watch the first program: the three calls instantiate `twice` for `int`, `double` and `std::string`, so the same `x + x` adds numbers and joins text. It prints `42 3 abab`.'),
    gotcha("A template's error message is about the instantiated code, so it is long and points inside the template; start from the first error and the note that names your call. Coming from C: `MAX(a++, b)` evaluates `a++` twice, the template does not. In older code you will see `template <class T>` with `typename T::type` tricks, `std::bind`, and `void*` plus function pointers where a template now gives type safety."),
    recap(
      'A function template is instantiated per set of types at the call; all arguments must agree on `T` unless you give it explicitly.',
      '`T` drops `const` and `&` by value, keeps `const` for `T&`, and becomes `int&` for an lvalue passed to `T&&`.',
      'A plain overload beats a template on a tie; templates live in headers because the compiler needs the body to instantiate.',
      'ADL finds functions in the argument types\' namespaces; `using std::swap; swap(a, b);` is the safe generic swap.',
    ),
  ],

  // ---------------------------------------------------------------- class templates
  'cpp-class-templates': [
    guess(
      'What does this program print?',
      cpp`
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
      ['5.5', '5', 'It does not compile: `Box b` needs `<double>`'],
      0,
      '5.5',
      '`Box b(2.5)` needs no `<double>`: since C++17 the compiler deduces the class template arguments from the constructor call, so `b` is a `Box<double>` and the sum is 5.5.',
    ),
    explain(
      'A class template is a family of types',
      "`template <class T> class Stack` defines no type by itself; `Stack<int>` and `Stack<std::string>` are two separate classes, each generated when used. Members defined outside the class repeat the template header and the full name: `template <class T> void Stack<T>::push(...)`. A member function is only instantiated if something calls it, so a class can hold members that would not compile for some `T` as long as they go unused.",
      cpp`
#include <iostream>
#include <vector>
template <class T> class Stack {
 public:
  void push(const T& x);
  T pop();
 private:
  std::vector<T> items_;
};
template <class T> void Stack<T>::push(const T& x) { items_.push_back(x); }
template <class T> T Stack<T>::pop() {
  T x = items_.back();
  items_.pop_back();
  return x;
}
int main() {
  Stack<int> s;
  s.push(1); s.push(2);
  std::cout << s.pop() << s.pop() << '\n';
}`,
      { output: '21' },
    ),
    explain(
      'Dependent names and typename',
      "Inside a template, `C::value_type` depends on `C`, so the compiler cannot know whether it names a type or a value until `C` is known. It assumes a value. Write `typename` to say it is a type: `typename C::const_iterator it = ...;`. C++20 lets you drop it in a few places, such as a function's return type, but not in a local declaration. The library convention `using value_type = T;` inside a container exists so generic code can ask `C::value_type`.",
      cpp`
#include <iostream>
#include <string>
#include <vector>
template <class C>
typename C::value_type first(const C& c) {
  typename C::const_iterator it = c.begin();
  return *it;
}
int main() {
  std::cout << first(std::vector<int>{7, 8}) << first(std::string("hi")) << '\n';
}`,
      { output: '7h' },
    ),
    explain(
      'Deducing class template arguments, and defaults',
      "CTAD (class template argument deduction, C++17) lets you leave out the arguments when a constructor shows them (C++20 also deduces a plain struct with no constructor, an aggregate, from the values in braces): `std::vector v{1, 2, 3}` is a `vector<int>`, `std::pair p{1, 'a'}` a `pair<int, char>`, `std::array a{4.5, 5.5}` an `array<double, 2>`. A template parameter may have a default, `template <class T, int N = 4>`, used when you write `Buf<char>`. Older code spells everything out or calls helpers such as `std::make_pair`.",
      cpp`
#include <array>
#include <iostream>
#include <type_traits>
#include <utility>
#include <vector>
template <class T, int N = 4> struct Buf { T data[N]; };
int main() {
  std::vector v{1, 2, 3};
  std::pair p{1, 'a'};
  std::array a{4.5, 5.5};
  Buf<char> b;
  std::cout << std::is_same_v<decltype(v), std::vector<int>> << p.second << a.size() << sizeof(b) << '\n';
}`,
      { output: '1a24' },
    ),
    explain(
      'Specialisation',
      "A specialisation replaces the template for particular arguments. A full specialisation fixes every argument, `template <> struct Name<bool>`. A partial specialisation fixes a pattern and keeps some parameters, `template <class T> struct Name<T*>`, which matches every pointer. The compiler picks the most specialised match. Only class templates (and variable templates) can be partially specialised; for functions, overload instead. The standard library does this: `std::vector<bool>` is a full specialisation with a different design.",
      cpp`
#include <iostream>
template <class T> struct Name { static constexpr const char* v = "other"; };
template <> struct Name<bool> { static constexpr const char* v = "bool"; };
template <class T> struct Name<T*> { static constexpr const char* v = "pointer"; };
int main() {
  std::cout << Name<int>::v << ' ' << Name<bool>::v << ' ';
  std::cout << Name<int*>::v << ' ' << Name<const char*>::v << '\n';
}`,
      { output: 'other bool pointer pointer' },
    ),
    explain(
      'Reading a header-only container',
      "A container in a header is a class template with raw storage: `T* data_`, a size and a capacity, nested names such as `using iterator = T*;`, and `begin()`/`end()` returning pointers, which is all range-for needs. `push_back` reallocates when full (copy to a bigger array, delete the old one), so every iterator and reference into the old array is invalid afterwards. This sketch owns memory but omits copying; a real container declares the rule-of-five members, or copies would delete one array twice.",
      cpp`
#include <iostream>
template <class T> struct Vec {
  using iterator = T*;
  T* data_ = nullptr; std::size_t size_ = 0, cap_ = 0;
  ~Vec() { delete[] data_; }
  void push_back(const T& x) {
    if (size_ == cap_) {
      T* nd = new T[cap_ = cap_ ? cap_ * 2 : 2];
      for (std::size_t i = 0; i < size_; ++i) nd[i] = data_[i];
      delete[] data_; data_ = nd;
    }
    data_[size_++] = x;
  }
  iterator begin() { return data_; }
  iterator end() { return data_ + size_; }
};
int main() { Vec<int> v; for (int i = 1; i <= 3; ++i) v.push_back(i); for (int x : v) std::cout << x << '\n'; }`,
      { output: '1\n2\n3' },
    ),
    explain(
      'CRTP: static polymorphism',
      "The curiously recurring template pattern passes the derived class as the base's argument: `struct Cat : Printable<Cat>`. The base can then call derived members with `static_cast<const D&>(*this)`, resolved at compile time: no `virtual`, no vptr, and the calls can be inlined, but each `D` has an unrelated base type, so you cannot keep different ones in one container. C++23 deducing `this` (`void show(this const auto& self)`, clang 18 and later) gives the same effect without the template.",
      cpp`
#include <iostream>
template <class D> struct Printable {
  void print() const { std::cout << static_cast<const D&>(*this).name() << '\n'; }
};
struct Cat : Printable<Cat> {
  const char* name() const { return "cat"; }
};
struct Dog : Printable<Dog> {
  const char* name() const { return "dog"; }
};
int main() {
  Cat{}.print();
  Dog{}.print();
}`,
      { output: 'cat\ndog' },
    ),
    watch('Watch the first program: `Box<int> a(3)` is spelled out, `Box b(2.5)` is deduced as `Box<double>`, and `3 + 2.5` is 5.5. It prints `5.5`.'),
    gotcha("`Stack<int>` and `Stack<long>` are unrelated types: a function taking `Stack<int>&` will not accept the other. A forgotten `typename` gives \"missing 'typename' prior to dependent type name\". Putting a template's member definitions in a `.cpp` fails at link time. In older code you will see `std::make_pair(1, 'a')` and `std::vector<int>::iterator` spelled out because CTAD and `auto` did not exist."),
    recap(
      'A class template is a family of types; out-of-class members repeat `template <class T>` and `Stack<T>::`.',
      '`typename` marks a dependent name as a type; CTAD deduces class arguments from the constructor call.',
      'Full and partial specialisation replace a template for chosen arguments; the most specialised one wins.',
      'A header-only container is a class template with `T*` storage that reallocates on growth; CRTP gives compile-time polymorphism.',
    ),
  ],

  // ---------------------------------------------------------------- auto, decltype
  'cpp-deduction': [
    guess(
      'What does this program print?',
      cpp`
#include <initializer_list>
#include <iostream>
int main() {
  auto x = {1, 2, 3};
  auto y{4};
  std::cout << x.size() << ' ' << y << '\n';
}`,
      ['3 4', 'It does not compile: `auto` cannot take braces', '1 4'],
      0,
      '3 4',
      '`auto x = {1, 2, 3}` deduces `std::initializer_list<int>`, which has a size of 3, while `auto y{4}` (one element, braces without `=`) deduces plain `int`.',
    ),
    explain(
      'auto follows the template deduction rules',
      "`auto x = e;` deduces like `template <class T> void f(T)`: references and top-level `const` are dropped. `auto&` keeps `const`, `auto*` takes a pointer, and `auto&&` is a forwarding reference (an lvalue gives an lvalue reference). Each line below prints 1 when the variable has the stated type. A braced list with `=` gives `std::initializer_list`, but `auto x{4}` is an `int`.",
      cpp`
#include <iostream>
#include <type_traits>
int main() {
  int i = 1;
  const int c = 2;
  auto a = c;
  auto& b = c;
  auto&& d = i;
  auto&& e = 3;
  std::cout << std::is_same_v<decltype(a), int> << std::is_same_v<decltype(b), const int&>;
  std::cout << std::is_same_v<decltype(d), int&> << std::is_same_v<decltype(e), int&&> << '\n';
}`,
      { output: '1111' },
    ),
    explain(
      'decltype gives the declared type',
      "`decltype(x)` is the type `x` was declared with, references included. `decltype(expression)` is the type of the expression, and for an lvalue expression that is a reference: `decltype((x))`, with the extra parentheses, is `int&`. It is how templates name a type they cannot spell. `decltype(x + 0.5)` is `double`. Use it for return types and aliases, not to avoid learning the type.",
      cpp`
#include <iostream>
#include <type_traits>
int main() {
  int x = 0;
  int& r = x;
  std::cout << std::is_same_v<decltype(x), int>;
  std::cout << std::is_same_v<decltype(r), int&>;
  std::cout << std::is_same_v<decltype((x)), int&>;
  std::cout << std::is_same_v<decltype(x + 0.5), double> << '\n';
}`,
      { output: '1111' },
    ),
    explain(
      'Return type deduction and decltype(auto)',
      "A function may write `auto` as its return type (C++14) and the compiler deduces it from the `return`, using the by-value rule, so a returned element is a copy. `decltype(auto)` keeps the exact type of the returned expression, references included, so it can return `int&`. Older code puts the type after the parameters, `auto f(int a, double b) -> decltype(a + b)`, which was the only way before C++14, and you will see it often.",
      cpp`
#include <iostream>
#include <vector>
auto first(std::vector<int>& v) { return v[0]; }
decltype(auto) firstRef(std::vector<int>& v) { return v[0]; }
auto sum(int a, double b) -> decltype(a + b) { return a + b; }
int main() {
  std::vector<int> v{1, 2};
  first(v);
  firstRef(v) = 9;
  std::cout << v[0] << ' ' << first(v) << ' ' << sum(1, 0.5) << '\n';
}`,
      { output: '9 9 1.5' },
    ),
    explain(
      'The proxy trap, and where auto helps',
      "Some containers return a proxy object instead of a reference. `std::vector<bool>` packs eight bools into a byte, so `v[0]` is a small object that points at a bit, and `auto b = v[0];` keeps that proxy, which keeps tracking the vector. Write the type you want (`bool c = v[0];`) when the proxy is not what you mean. Use `auto` to avoid repeating a long type (`auto it = m.find(k);`) or when the type is obvious from the right side; spell the type when it matters.",
      cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<bool> v{true, true};
  auto b = v[0];
  bool c = v[0];
  v[0] = false;
  std::cout << b << c << '\n';
}`,
      { output: '01' },
    ),
    explain(
      'Forwarding references and std::forward',
      "A parameter `T&&` where `T` is deduced is a forwarding reference: it binds to lvalues (`T` becomes `int&`) and rvalues. Reference collapsing makes `T& &&` mean `T&`; only `&&` with `&&` stays `&&`. Inside the function the parameter has a name, so it is an lvalue, and passing it on picks the lvalue overload. `std::forward<T>(x)` casts it back to what the caller passed: a conditional `std::move`. Use it on forwarding references only, once per argument. `make_unique` and `emplace_back` do this.",
      cpp`
#include <iostream>
#include <utility>
void take(int&) { std::cout << "lvalue "; }
void take(int&&) { std::cout << "rvalue "; }
template <class T> void bad(T&& x) { take(x); }
template <class T> void good(T&& x) { take(std::forward<T>(x)); }
int main() {
  int n = 1;
  bad(n);
  bad(2);
  good(n);
  good(2);
  std::cout << '\n';
}`,
      { output: 'lvalue lvalue lvalue rvalue' },
    ),
    watch('Watch the first program: the braces after `=` make `x` a `std::initializer_list<int>` of three elements, and `y{4}` is an ordinary `int`. It prints `3 4`.'),
    gotcha("`auto` copies: `auto s = names[0];` copies the string, so use `const auto&` to look. `auto x = {1}` is a list, not an int. `auto` on `std::vector<bool>` elements and on expression templates keeps a proxy that can dangle. In older code you will see the type written out in full, trailing return types, and `typedef`; modern code lets `auto` and `decltype` do it."),
    recap(
      '`auto` drops references and top-level `const`; `auto&` keeps `const`; `auto&&` forwards; `auto x = {..}` is an initializer_list.',
      '`decltype(x)` is the declared type; `decltype((x))` and any lvalue expression give a reference.',
      '`auto` returns a copy, `decltype(auto)` returns exactly what the expression is; `-> decltype(...)` is the older trailing form.',
      '`auto` keeps proxies such as `vector<bool>::reference`. A deduced `T&&` is a forwarding reference: `std::forward<T>(x)` passes on lvalue-ness.',
    ),
  ],
};
