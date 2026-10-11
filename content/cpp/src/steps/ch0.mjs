// C++ Chapter 0 · A C programmer's first C++ (WP-CPP-01). Every sample is compiled with clang (-std=c++23 -fno-exceptions,
// -Wall -Wextra -Wpedantic -Wshadow) and run on the Inkling runner by build-stage1.mjs; quoted output is checked.
// Facts follow cppreference.com and the C++ Core Guidelines (links in `sources`, checked 2026-10-24).
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

export const sources = {
  'cpp-from-java-python': [
    cppref('c/language/pointer', 'C pointers (declarations)'),
    cppref('c/memory/malloc', 'malloc (C)'),
    cppref('c/preprocessor/replace', 'Macro replacement (C)'),
    cppref('cpp/language/translation_phases', 'Translation phases'),
  ],
  'cpp-compile-model': [
    cppref('cpp/language/namespace', 'Namespaces'),
    cppref('cpp/language/inline', 'inline specifier and the one-definition rule'),
    cppref('cpp/language/main_function', 'main function'),
    cppref('cpp/header/cstdio', '<cstdio>'),
  ],
  'cpp-streams': [
    cppref('cpp/io/basic_istream/operator_gtgt', 'operator>> of basic_istream'),
    cppref('cpp/io/manip/endl', 'std::endl'),
    cppref('cpp/io/basic_ios/eof', 'basic_ios::eof'),
    cppref('cpp/io/print', 'std::print (C++23)'),
  ],
  'cpp-string': [
    cppref('cpp/string/basic_string/operator_at', 'std::string::operator[]'),
    cppref('cpp/string/basic_string/find', 'std::string::find'),
    cppref('cpp/string/basic_string_view', 'std::string_view'),
    cppref('cpp/string/basic_string/c_str', 'std::string::c_str'),
  ],
  'cpp-vector': [
    cppref('cpp/container/vector', 'std::vector'),
    cppref('cpp/container/vector/reserve', 'vector::reserve'),
    cppref('cpp/container/vector/erase', 'vector::erase'),
    cppref('cpp/container/span', 'std::span (C++20)'),
  ],
  'cpp-references': [
    cppref('cpp/language/reference', 'Reference declaration'),
    cppref('cpp/language/range-for', 'Range-based for loop'),
    cpg('rf-in', 'F.16: pass cheaply-copied types by value, others by const reference'),
  ],
  'cpp-auto-init': [
    cppref('cpp/language/auto', 'Placeholder type specifiers (auto)'),
    cppref('cpp/language/list_initialization', 'List-initialization and narrowing'),
    cppref('cpp/language/structured_binding', 'Structured binding declaration'),
    cppref('cpp/language/nullptr', 'nullptr'),
  ],
};

export default {
  // ---------------------------------------------------------------- the C-skip primer
  'cpp-from-java-python': [
    guess(
      'You can skip this lesson if you finished the C track. It is for Java and Python programmers who start here. What does this program print?',
      cpp`
#include <cstdio>
int main() {
  int x = 5;
  int* p = &x;
  *p = 9;
  std::printf("%d\n", x);
}`,
      ['5', '9', 'An address, a large number'],
      1,
      '9',
      '`p` holds the address of `x`, and `*p = 9` writes through that address, so `x` itself changes. Java and Python hide this: here the address is a value you hold and use.',
    ),
    explain(
      'Pointers and addresses',
      "A variable lives at an address in memory. `&x` is that address, a type such as `int*` holds one, and `*p` follows it back to the variable. A pointer is a plain value, not a checked reference: `p + 1` is the next `int` in memory (not the next byte), and nothing stops you moving past the data. Passing `&n` lets a function change the caller's variable, because the function receives the address, not a copy of `n`. The C track's Chapter 1 teaches this in full.",
      cpp`
#include <cstdio>
void bump(int* p) { *p += 1; }
int main() {
  int n = 4;
  bump(&n);
  int* q = &n;
  *q += 10;
  std::printf("%d %d\n", n, *q);
}`,
      { output: '15 15' },
    ),
    explain(
      'Arrays and C strings',
      "A C array is a fixed number of values side by side. It does not store its length, and indexing past the end is not checked: that is undefined behaviour (anything may happen; on this runner it often looks fine). Passed to a function, an array turns into a pointer to its first element and the length is lost. A C string is a `char` array whose last element is a zero byte, `'\\0'`. `strlen` counts up to that zero byte; `sizeof` gives the size of the whole array, which includes it. `\"hi\"` occupies 3 bytes: h, i, `'\\0'`. In `printf`, `%d` prints an `int` and `%zu` a size; `const char*` is a pointer to characters you may read but not change.",
      cpp`
#include <cstdio>
#include <cstring>
int main() {
  int a[3] = {10, 20, 30};
  char s[] = "hi";
  std::printf("%d %zu %zu\n", *(a + 1), sizeof s, std::strlen(s));
}`,
      { output: '20 3 2' },
    ),
    explain(
      'Structs are copied by value',
      "A `struct` bundles fields into one value. Assigning one struct to another copies every field, and passing a struct to a function copies it too, so the function works on its own copy. That is different from Java and Python, where assignment shares one object. A struct holds no hidden header and no methods in C (C++ adds methods, from Chapter 1 on). To let a function change the caller's struct, pass its address.",
      cpp`
#include <cstdio>
struct Pt { int x; int y; };
int main() {
  Pt a = {1, 2};
  Pt b = a;
  b.x = 9;
  std::printf("%d %d\n", a.x, b.x);
}`,
      { output: '1 9' },
    ),
    explain(
      'malloc, free and who owns the memory',
      "`malloc(n)` asks for `n` bytes on the heap and returns a pointer; the bytes are not cleared. There is no garbage collector: the code that owns the block must call `free` on it exactly once. The three classic bugs are a leak (never freed), a double free (freed twice) and a use after free (reading or writing the block after `free`); the last two are undefined behaviour. C++ needs the cast `(int*)` that C does not, and the rest of this track replaces `malloc` with types that free for you.",
      cpp`
#include <cstdio>
#include <cstdlib>
int main() {
  int* v = (int*)std::malloc(3 * sizeof(int));
  for (int i = 0; i < 3; i++) v[i] = i + 1;
  std::printf("%d\n", v[0] + v[1] + v[2]);
  std::free(v);
}`,
      { output: '6' },
    ),
    explain(
      'Headers, translation units and macros',
      "The compiler handles one source file at a time. `#include` pastes the named header's text first, and the result is a translation unit. A header declares what other files may use (a promise), the `.c`/`.cpp` file defines it, and the linker joins every call to its definition, so a missing definition is a link error. The preprocessor also runs before the compiler: `#define SQUARE(x) x * x` is text replacement, so `SQUARE(1 + 2)` becomes `1 + 2 * 1 + 2`, which is 5, not 9.",
      cpp`
#include <cstdio>
#define SQUARE(x) x * x
int main() {
  std::printf("%d\n", SQUARE(1 + 2));
}`,
      { output: '5' },
    ),
    watch('Watch `p`: it starts at the first element, `p + 1` moves it to the second, and `*p = 99` writes into that element, so the array changes. It prints `10 99 30`.'),
    gotcha("If you know Java or Python: there is no garbage collector, no bounds check, and no exception when you get it wrong. `=` on a struct copies its fields. A string is a `char` array with a zero byte at the end. Undefined behaviour means the program may crash, print garbage, or seem to work today; on this runner, writes past an array are silent. Every `malloc` needs one `free`."),
    recap(
      'A pointer holds an address; `*p` follows it, `p + 1` moves one element.',
      'Arrays do not know their length or check indexes; a C string ends with a zero byte.',
      'Structs copy by value; `malloc` memory must be freed exactly once by its owner.',
      'Each source file is compiled alone, the linker joins them, and macros are text replacement.',
    ),
  ],

  // ---------------------------------------------------------------- compile model
  'cpp-compile-model': [
    guess(
      'What does this program print?',
      cpp`
#include <cstdio>
namespace app {
int twice(int n) { return 2 * n; }
}
int main() {
  std::printf("%d\n", app::twice(21));
}`,
      ['42', 'A compile error: twice is not declared', 'Nothing: namespaces hide the function'],
      0,
      '42',
      '`app::twice` names the function inside the namespace `app`. The prefix `app::` is how code outside the namespace reaches it.',
    ),
    explain(
      'Compiling C++ files',
      "This chapter is for programmers who know C. If you have never programmed, start with the C track's Chapter 0 and come back. C++ is built like C: each `.cpp` file is compiled on its own, then the linker joins the results. The compiler is `clang++`, here with `-std=c++23`. Headers are usually `.hpp`, and the standard library headers have no extension: `<vector>`, `<string>`, `<cstdio>`. A `main` that reaches its closing brace returns 0 by itself, so the examples leave `return 0;` out; the value it returns is the exit code, and `int main(int argc, char** argv)` receives the arguments as in C.",
      cpp`
#include <cstdio>
int main() {
  std::printf("hello from C++\n");
}`,
      { output: 'hello from C++' },
    ),
    explain(
      'Namespaces and std::',
      "A namespace is a named scope that keeps names apart. The whole standard library lives in `std`, so you write `std::printf`. `a::b::name` reaches a name, `namespace app::cfg {}` (C++17) opens nested ones, `using std::string;` brings in one name, and `using namespace std;` brings in all of them. The last is fine in a small `.cpp` file but never belongs in a header, because it leaks into every file that includes it.",
      cpp`
#include <cstdio>
namespace net { namespace tcp { int port() { return 80; } } }
namespace app::cfg { int port() { return 8080; } }
using app::cfg::port;
int main() {
  std::printf("%d %d\n", net::tcp::port(), port());
}`,
      { output: '80 8080' },
    ),
    explainErr(
      'C++ is not a superset of C',
      "Most C compiles as C++, but not all of it. The classic break: C converts `void*` to any pointer type silently, and C++ refuses without a cast, so `int* p = malloc(8);` is an error. Also different: calling an undeclared function is an error in C++, `f()` means \"no parameters\", and a character literal such as `'a'` has type `char`. In practice C++ code rarely calls `malloc`; containers and smart pointers (later) do that job. In the example, line 3 does not compile.",
      cpp`
#include <cstdlib>
int main() {
  int* p = std::malloc(8);
  std::free(p);
}`,
      3,
      'void',
    ),
    explain(
      'Headers, include guards and inline',
      "A header holds declarations and small definitions that many `.cpp` files share. `#include` pastes its text, so a header reached twice would be defined twice: an include guard (`#ifndef NAME`, `#define NAME`, `#endif`) makes the second paste empty. A function with its body in a header, included by two `.cpp` files, would be defined twice and fail to link (\"duplicate symbol\"). Marking it `inline` allows one identical definition per file, which is how header-only libraries work. The sample pastes one header twice.",
      cpp`
// area.hpp
#ifndef AREA_HPP
#define AREA_HPP
inline int area(int w, int h) { return w * h; }
#endif
// the same header pasted a second time:
#ifndef AREA_HPP
#define AREA_HPP
inline int area(int w, int h) { return w * h; }
#endif
#include <cstdio>
int main() { std::printf("%d\n", area(3, 4)); }`,
      { output: '12' },
    ),
    explain(
      'In older code you will see',
      "Older and C-style code still compiles, so you will read it. `<stdio.h>` is the C header; `<cstdio>` is the C++ form, which declares `std::printf` (and may also declare `::printf`). `typedef struct {...} Name;` is a C habit, since C++ needs only `struct Name {...};`. `#define LIMIT 10` is a text macro; `constexpr int kLimit = 10;` is a typed constant the compiler knows at compile time. `NULL` is the old null pointer; Chapter 0 later introduces `nullptr`.",
      cpp`
#include <stdio.h>
typedef struct Box { int w; } Box_t;
struct Mid { int w; };
#define LIMIT 10
constexpr int kLimit = 10;
int main() {
  Box_t a{3};
  Mid m{4};
  printf("%d %d %d %d\n", a.w, m.w, LIMIT, kLimit);
}`,
      { output: '3 4 10 10' },
    ),
    explain(
      'Declare in the header, define in a .cpp',
      "A header may declare a member function and leave out its body: `void add(int k);`. One `.cpp` file then holds the definition, written outside the class as `void Counter::add(int k) { ... }`, where `Counter::` says which class it belongs to. To read a class you find the declaration in the header and the body in the `.cpp` by searching for `Counter::add`. Inside the class body a function written in full is defined there and is implicitly `inline`. Below, one file shows both halves.",
      cpp`
#include <iostream>
// counter.hpp
struct Counter {
  int n = 0;
  void add(int k);
  int get() const { return n; }
};
// counter.cpp
void Counter::add(int k) { n += k; }
// main.cpp
int main() {
  Counter c;
  c.add(3);
  std::cout << c.get() << '\n';
}`,
      { output: '3' },
    ),
    watch('Watch the call `geo::half(5)`: the name is looked up inside `geo`, the argument 5 becomes a `double`, and the function returns half of it. It prints `2.5`.'),
    gotcha("`using namespace std;` in a header pastes every standard name into every file that includes it, and an ordinary (non-`inline`) function body in a header breaks the link as soon as two `.cpp` files include it. When you report a bug, shrink it to the smallest `main.cpp` that fails with the same flags: five lines anyone can compile and run."),
    recap(
      'Each `.cpp` file is compiled alone; the linker joins them; `main` returns 0 if it ends.',
      '`ns::name` reaches a name in a namespace; keep `using namespace` out of headers.',
      'C++ is not a C superset: `void*` needs a cast, and undeclared functions are errors.',
      'Include guards stop double pastes; `inline` lets a header define functions.',
    ),
  ],
};
