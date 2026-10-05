// C++ Chapter 0, part 3: references, auto and initialisation (WP-CPP-01).
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-references',
    lesson: {
      mentalModel: 'A reference is another name for an existing object: bound once, never null, and r = b copies a value rather than rebinding. T& lets a function change the caller\'s object, const T& reads a big one without copying, and a reference to a local or a temporary dangles.',
      snippet: cpp`
#include <iostream>
int main() {
  int a = 1, b = 2;
  int& r = a;
  r = b;
  r = 10;
  std::cout << a << ' ' << b << '\n';
}`,
      gotcha: 'Never return a reference or pointer to a local variable; it dangles at the closing brace. A range-for variable is a copy unless written T& or const auto&.',
    },
    questions: [
      po('a', 1, 'A reference parameter changes the caller\'s variable. What does this program print?', cpp`
#include <iostream>
void add_one(int& n) { ++n; }
int main() {
  int v = 5;
  add_one(v);
  add_one(v);
  std::cout << v << '\n';
}`, ['`n` is another name for `v`.']),
      po('b', 2, 'Assigning to a reference assigns to its target. What does this program print?', cpp`
#include <iostream>
int main() {
  int a = 1, b = 2;
  int& r = a;
  r = b;
  b = 7;
  std::cout << a << ' ' << r << ' ' << b << '\n';
}`, ['`r = b` copied the value 2 into `a`; `b` is a separate variable afterwards.']),
      sa('c', 2, 'Which of `T*` and `T&` can hold "no object", that is, be null? Answer with the type.', ['T*', 'T *', 'pointer', 'a pointer', 'the pointer'], ['One of them must always be bound to an object.'],
        reason('cppreference reference declaration: a reference must be bound to a valid object and cannot be null; a pointer may be nullptr (lesson: "can never be null").')),
      mcq('d', 2, 'Which parameter type reads a long `std::string` without copying it, cannot change it, and also accepts a literal such as `"abc"`?', [
        '`std::string s`',
        '`const std::string& s`',
        '`std::string& s`',
        '`std::string* s`',
      ], 1, ['A literal is a temporary string; which reference kind can bind to a temporary?'],
        { checks: [
          { code: cpp`
#include <iostream>
#include <string>
std::size_t length(const std::string& s) { return s.size(); }
int main() {
  std::cout << length("abc") << '\n';
}`, output: '3' },
          { code: cpp`
#include <string>
std::size_t length(std::string& s) { return s.size(); }
int main() {
  return (int)length("abc");
}`, error: { line: 4, contains: 'no matching function' } },
        ] }),
      po('e', 3, 'The range-for variable is a copy unless it is a reference. What does this program print?', cpp`
#include <iostream>
#include <string>
#include <vector>
int main() {
  std::vector<std::string> w = {"a", "b"};
  for (std::string s : w) s += "!";
  for (std::string& s : w) s += "?";
  for (const auto& s : w) std::cout << s << ' ';
  std::cout << '\n';
}`, ['Only the second loop changes the elements.']),
      mcq('f', 3, 'Which of these functions leaves its caller with a dangling reference?', [
        '`label`',
        '`first`',
        '`size_of`',
        'All three',
      ], 0, ['Where does `s` live, and when does it die?'],
        reason('cppreference reference declaration (lifetime): a reference to an object whose lifetime ended is dangling. label returns a reference to its local s, destroyed at the closing brace; first returns an element of the caller\'s vector; size_of returns by value.'),
        cpp`
const std::string& label() { std::string s = "x"; return s; }
int& first(std::vector<int>& v) { return v[0]; }
int size_of(const std::vector<int>& v) { return (int)v.size(); }`),
      fix('g', 4, 'The function should append the total of the numbers to the caller\'s vector, so the program should print 4. Which line is wrong?', cpp`
#include <iostream>
#include <vector>
void add_total(std::vector<int> v) {
  int t = 0;
  for (int x : v) t += x;
  v.push_back(t);
}
int main() {
  std::vector<int> nums = {1, 2, 3};
  add_total(nums);
  std::cout << nums.size() << '\n';
}`, [3], ['A plain parameter is a copy of the argument.'], { line: 3, text: 'void add_total(std::vector<int>& v) {' }, '4'),
    ],
  },

  {
    concept: 'cpp-auto-init',
    lesson: {
      mentalModel: 'auto takes the initialiser\'s type and drops const and references; T x{}; zero-initialises while T x; of a built-in type is uninitialised, and braces refuse narrowing. vector(3, 4) is three 4s but vector{3, 4} is two elements; nullptr is the null pointer; structured bindings name the parts of a pair, struct or array.',
      snippet: cpp`
#include <iostream>
#include <string>
int main() {
  int a{};
  int b = 3;
  int c(4);
  int d{5};
  std::string s(3, 'a');
  std::cout << a << b << c << d << ' ' << s << '\n';
}`,
      gotcha: 'auto copies: auto s = names[0]; copies the string, so write const auto& s to look for free. Braces prefer a list constructor: std::vector<int> v{5}; is one element, std::vector<int> v(5); is five zeros.',
    },
    questions: [
      po('a', 1, 'auto takes its type from the initialiser. What does this program print?', cpp`
#include <iostream>
int main() {
  auto a = 5 / 2;
  auto b = 5 / 2.0;
  auto c = 'x' + 1;
  std::cout << a << ' ' << b << ' ' << c << '\n';
}`, ['The letter x has the code 120.']),
      mcq('b', 2, 'Does this file, which initialises an `int` from a `double` with braces, compile? Pick the best verdict.', [
        'It compiles; i is 2',
        'It compiles with a warning; i is 2',
        'It compiles; i is 3',
        'It does not compile: braces refuse the narrowing double-to-int conversion',
      ], 3, ['Compare initialising with `=` and with `{}`.'],
        { checks: [{ code: cpp`
int main() {
  double d = 2.7;
  int i{d};
  return i;
}`, error: { line: 3, contains: 'narrow' } }] }, cpp`
int main() {
  double d = 2.7;
  int i{d};
  return i;
}`),
      po('c', 2, 'Parentheses and braces pick different constructors. What does this program print?', cpp`
#include <iostream>
#include <vector>
int main() {
  std::vector<int> a(2, 9);
  std::vector<int> b{2, 9};
  std::vector<int> c{9};
  std::cout << a.size() << b.size() << c.size() << ' ' << a[1] + b[0] + c[0] << '\n';
}`, ['`a` is the count-and-value form; `b` and `c` list their elements.']),
      po('d', 3, 'A structured binding is a copy unless it is written with &. What does this program print?', cpp`
#include <iostream>
struct Pt { int x; int y; };
int main() {
  Pt p{1, 2};
  auto [a, b] = p;
  a = 10;
  auto& [c, d] = p;
  c = 20;
  std::cout << p.x << ' ' << a << ' ' << p.y + b + d << '\n';
}`, ['Only the second binding refers to `p` itself.']),
      mcq('e', 3, 'Pick the verdict for this file with `auto x;`: does it compile?', [
        'It compiles; x is an int',
        'It compiles; x is uninitialised',
        'It does not compile: auto needs an initialiser to deduce the type from',
        'It compiles with a warning',
      ], 2, ['What type could the compiler possibly deduce here?'],
        { checks: [{ code: cpp`
int main() {
  auto x;
  x = 5;
}`, error: { line: 2, contains: 'initializer' } }] }, cpp`
int main() {
  auto x;
  x = 5;
}`),
      sa('f', 3, 'With `struct Pt { int x; int y; };`, what value does `p.x` hold after `Pt p{};`? Answer with the number.', ['0', 'zero'], ['Empty braces value-initialise.'],
        { checks: [{ code: cpp`
#include <iostream>
struct Pt { int x; int y; };
int main() {
  Pt p{};
  std::cout << p.x << '\n';
}`, output: '0' }] }),
      fix('g', 4, 'The loop should add 10 to the x of every point, so the program should print `11 13`. Which line is wrong?', cpp`
#include <iostream>
struct Pt { int x; int y; };
int main() {
  Pt pts[2] = {{1, 2}, {3, 4}};
  for (auto p : pts) p.x += 10;
  std::cout << pts[0].x << ' ' << pts[1].x << '\n';
}`, [5], ['`auto` drops the reference, so `p` is a copy.'], { line: 5, text: '  for (auto& p : pts) p.x += 10;' }, '11 13'),
    ],
  },
];
