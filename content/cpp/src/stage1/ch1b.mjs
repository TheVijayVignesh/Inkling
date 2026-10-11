// C++ Chapter 1, part 2: overloading and conversions (WP-CPP-01).
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-overloading',
    lesson: {
      mentalModel: 'The compiler picks among same-named functions by ranking each argument: exact match, then promotion, then conversion; a tie is an ambiguity error and a deleted overload that wins is an error. Operators are functions: << is a non-member that returns the stream, prefix ++ returns a reference and postfix a copy, and a defaulted <=> supplies all comparisons.',
      snippet: cpp`
#include <iostream>
struct Pt {
  int x, y;
  Pt operator+(const Pt& o) const { return {x + o.x, y + o.y}; }
  bool operator==(const Pt& o) const { return x == o.x && y == o.y; }
};
std::ostream& operator<<(std::ostream& os, const Pt& p) {
  return os << '(' << p.x << ',' << p.y << ')';
}
int main() {
  Pt a{1, 2}, b{3, 4};
  std::cout << a + b << ' ' << (a == b) << '\n';
}`,
      gotcha: 'An argument that matches nothing exactly can be ambiguous between two conversions, and a deleted overload that wins is still a compile error.',
    },
    questions: [
      po('a', 1, 'Each call picks the overload whose parameter matches best. What does this program print?', cpp`
#include <iostream>
void f(int) { std::cout << "i "; }
void f(double) { std::cout << "d "; }
void f(const char*) { std::cout << "s "; }
int main() {
  f(3);
  f(3.0);
  f("3");
  f('3');
  std::cout << '\n';
}`, ['A `char` is promoted to `int`.']),
      po('b', 2, 'Promotion ranks above conversion. What does this program print?', cpp`
#include <iostream>
void h(int) { std::cout << "int "; }
void h(double) { std::cout << "double "; }
int main() {
  h(2.5f);
  h(short(1));
  h('b');
  h(true);
  std::cout << '\n';
}`, ['A `float` is promoted to `double`; `short`, `char` and `bool` are promoted to `int`.']),
      mcq('c', 2, 'The file declares `void g(unsigned)` and `void g(double)`, then calls `g(5)`. What happens?', [
        'It calls g(unsigned)',
        'It calls g(double)',
        'It does not compile: the call is ambiguous',
        'It compiles with a warning',
      ], 2, ['`int` to `unsigned` and `int` to `double` are both plain conversions.'],
        { checks: [{ code: cpp`
void g(unsigned) {}
void g(double) {}
int main() {
  g(5);
}`, error: { line: 4, contains: 'ambiguous' } }] }),
      po('d', 3, 'Prefix ++ returns the updated object and postfix ++ returns a copy of the old one. What does this program print?', cpp`
#include <iostream>
struct V {
  int n;
  V& operator++() { ++n; return *this; }
  V operator++(int) { V old = *this; ++n; return old; }
};
int main() {
  V a{1};
  V b = a++;
  V c = ++a;
  std::cout << b.n << ' ' << a.n << ' ' << c.n << '\n';
}`, ['`b` is a copy of `a` from before the increment.']),
      mcq('e', 3, 'Does this file, which streams a plain struct to `cout`, compile? Pick the best verdict.', [
        'No: there is no operator<< that prints a Box',
        'Yes, it prints the contents of the Box',
        'Yes, it prints the address of the Box',
        'Yes, with a warning',
      ], 0, ['Which `<<` operators does the standard library provide, and for which types?'],
        { checks: [{ code: cpp`
#include <iostream>
struct Box { int v; };
int main() {
  Box b{1};
  std::cout << b << '\n';
}`, error: { line: 5, contains: 'invalid operands' } }] }, cpp`
#include <iostream>
struct Box { int v; };
int main() {
  Box b{1};
  std::cout << b << '\n';
}`),
      mcq('f', 3, 'Which is the usual declaration of stream output for a type `T`?', [
        '`void operator<<(const T& t, std::ostream& os)`',
        '`std::ostream& operator<<(std::ostream& os, const T& t)`',
        '`T& operator<<(T& t)` as a member of T',
        '`std::ostream operator<<(std::ostream os, T t)`',
      ], 1, ['The stream is on the left of `<<`, and the result must allow chaining.'],
        { checks: [{ code: cpp`
#include <iostream>
struct T { int v; };
std::ostream& operator<<(std::ostream& os, const T& t) { return os << t.v; }
int main() {
  T a{1}, b{2};
  std::cout << a << b << '\n';
}`, output: '12' }] }),
      sa('g', 4, 'A struct has the members `major` and then `minor`, and a defaulted `<=>`. Which member decides `a < b` first? Name it.', ['major', 'the major member'], ['Members are compared in declaration order.'],
        { checks: [{ code: cpp`
#include <compare>
#include <iostream>
struct Ver {
  int major;
  int minor;
  auto operator<=>(const Ver&) const = default;
};
int main() {
  Ver a{1, 9}, b{2, 0};
  std::cout << (a < b) << '\n';
}`, output: '1' }] }),
      fix('h', 4, 'The program should print `1,2 3,4`, but it does not compile. Which line is wrong?', cpp`
#include <iostream>
struct P { int x; int y; };
void operator<<(std::ostream& os, const P& p) { os << p.x << ',' << p.y; }
int main() {
  P a{1, 2}, b{3, 4};
  std::cout << a << ' ' << b << '\n';
}`, [3, 6], ['After `std::cout << a`, what is left to the right of the next `<<`? The compiler reports line 6, but the declaration it complains about is on line 3.'], { line: 3, text: 'std::ostream& operator<<(std::ostream& os, const P& p) { return os << p.x << \',\' << p.y; }' }, '1,2 3,4'),
    ],
  },

  {
    concept: 'cpp-conversions',
    lesson: {
      mentalModel: 'Arithmetic promotes small types and turns an int into a double when they meet; assigning a double to an int truncates. Say static_cast when you mean a conversion and avoid C casts, const_cast and reinterpret_cast. Mixing signed and unsigned converts to unsigned, unsigned arithmetic wraps, and enum class does not convert to int implicitly.',
      snippet: cpp`
#include <iostream>
int main() {
  int a = 7;
  double x = 3.9;
  int i = x;
  double r = a / 2;
  double q = a / 2.0;
  char c = 'a';
  int up = c + 1;
  std::cout << i << ' ' << r << ' ' << q << ' ' << up << '\n';
}`,
      gotcha: 'Mixing size() (unsigned) with a negative int, or assigning a double to an int, loses information without an error; turn on -Wconversion in your own builds.',
    },
    questions: [
      po('a', 1, 'Integer division happens before the result is stored in a double. What does this program print?', cpp`
#include <iostream>
int main() {
  int a = 9;
  double h = a / 4;
  double k = a / 4.0;
  std::cout << h << ' ' << k << '\n';
}`, ['`a / 4` has two `int`s, so it is an integer division.']),
      mcq('b', 2, 'Does this file, which assigns a scoped enumerator to an `int`, compile? Pick the best verdict.', [
        'Yes, and n is 1',
        'No: a scoped enum does not convert to int implicitly',
        'Yes, with a warning',
        'Yes, and n is 0',
      ], 1, ['What does `enum class` change compared with a plain `enum`?'],
        { checks: [{ code: cpp`
enum class Dir { Up, Down };
int main() {
  int n = Dir::Down;
  return n;
}`, error: { line: 3, contains: 'cannot initialize' } }] }, cpp`
enum class Dir { Up, Down };
int main() {
  int n = Dir::Down;
  return n;
}`),
      po('c', 3, 'Unsigned arithmetic wraps; integer division truncates toward zero. What does this program print?', cpp`
#include <iostream>
int main() {
  unsigned char c = 200;
  c += 100;
  int i = -5;
  std::cout << static_cast<int>(c) << ' ' << i / 2 << ' ' << i % 2 << '\n';
}`, ['200 + 100 = 300, and an `unsigned char` holds 0 to 255.']),
      mcq('d', 3, 'Which statement about the C-style cast `(T)x` is true?', [
        'It is the same as `static_cast<T>(x)`',
        'It is checked at run time',
        'It may silently act as `const_cast`, `static_cast` or `reinterpret_cast`',
        'It only works on numbers',
      ], 2, ['The lesson lists the order in which it tries the named casts.'],
        reason('cppreference explicit_cast: a C-style cast tries const_cast, then static_cast, then static_cast followed by const_cast, then reinterpret_cast, then reinterpret_cast followed by const_cast, and uses the first that satisfies the requirements.')),
      mcq('e', 3, 'Does this file, which uses `static_cast` on a `const int*`, compile? Pick the best verdict.', [
        'Yes, and it removes the const',
        'Yes, with a warning',
        'No: a static_cast cannot remove const',
        'It compiles but crashes',
      ], 2, ['Which of the named casts is allowed to remove `const`?'],
        { checks: [{ code: cpp`
int main() {
  const int v = 4;
  const int* p = &v;
  int* q = static_cast<int*>(p);
  return *q;
}`, error: { line: 4, contains: 'static_cast' } }] }, cpp`
int main() {
  const int v = 4;
  const int* p = &v;
  int* q = static_cast<int*>(p);
  return *q;
}`),
      fix('f', 4, 'The program should print the average of the numbers, `3.5`, but it prints 3. Which line is wrong?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> v = {3, 4};
  int total = 0;
  for (int x : v) total += x;
  double avg = total / v.size();
  std::cout << avg << '\n';
}`, [7], ['Both operands of the division are integers.'], { line: 7, text: '  double avg = static_cast<double>(total) / v.size();' }, '3.5'),
    ],
  },
];
