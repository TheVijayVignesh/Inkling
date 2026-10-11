// C++ Chapter 0, part 1: the C-skip primer and the compile model (WP-CPP-01). Predict-output keys are filled by the build
// (src/keys.json); mcq / multi_select keys were checked by hand with the probes listed in docs/audit/fixes/WP-CPP-01.md.
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

export default [
  {
    concept: 'cpp-from-java-python',
    lesson: {
      mentalModel: 'A short refresher of the C you need before C++, for Java and Python programmers who skipped the C track: pointers hold addresses, arrays and C strings carry no length checks, structs copy by value, malloc memory has one owner who must free it, and each source file is compiled alone and joined by the linker. If you finished the C track, skip it.',
      snippet: cpp`
#include <cstdio>
int main() {
  int a[3] = {10, 20, 30};
  int* p = a;
  p = p + 1;
  *p = 99;
  std::printf("%d %d %d\n", a[0], a[1], a[2]);
}`,
      gotcha: 'There is no garbage collector, no bounds check and no exception: a struct assignment copies its fields, a string is a char array ending in a zero byte, and undefined behaviour may crash, print garbage or seem to work.',
    },
    questions: [
      po('a', 1, 'Pointer arithmetic moves by whole elements. What does this program print?', cpp`
#include <cstdio>
int main() {
  int d[4] = {1, 2, 3, 4};
  int* q = d + 2;
  std::printf("%d %d\n", *q, *(q - 1));
}`, ['`d + 2` points at the element with index 2.']),
      po('b', 2, 'The macro is replaced by text before the compiler runs. What does this program print?', cpp`
#include <cstdio>
#define DOUBLE(x) x + x
int main() {
  std::printf("%d\n", 3 * DOUBLE(2));
}`, ['Write out `3 * 2 + 2` and remember that `*` binds tighter than `+`.']),
      mcq('c', 2, 'How many bytes does `char name[] = "Ada";` occupy?', ['3', '4', '5', '8'], 1,
        ['Count the letters, then the terminating zero byte.'],
        { checks: [{ code: cpp`
#include <cstdio>
int main() {
  char name[] = "Ada";
  std::printf("%zu\n", sizeof name);
}`, output: '4' }] }),
      multi('d', 3, 'Which of these are bugs in a program that uses `malloc` and `free`? Select all that apply.', [
        'Calling `free` twice on the same pointer',
        'Never calling `free` on a block that is no longer needed, in a long-running program',
        'Reading `*p` after `free(p)`',
        'Calling `free(p)` once when the owner is done with `p`',
        'Passing `&n` of a local `int` to a function that takes `int*`',
      ], [0, 1, 2], ['Two of the bugs corrupt memory; one only wastes it.'],
        reason('Double free, use after free and a leak are the three classic errors named in the lesson (cppreference free: behaviour is undefined if the pointer was already freed or is used afterwards). A single free by the owner is the correct pattern, and passing the address of a local is how C functions change the caller\'s variable.')),
      sa('e', 3, 'A program has `main.cpp` and `util.cpp`. The compiler turns each into its own object. What do we call the tool that then joins them into one executable, matching calls to definitions?', ['linker', 'the linker', 'ld', 'lld', 'wasm-ld'], ['It reports "undefined" or "duplicate" symbol errors.'],
        reason('The lesson states that the linker joins every call to its definition; a missing definition is a link error.')),
      fix('f', 4, 'The function should add 10 to the caller\'s `n`, so the program should print 11. Which line is wrong?', cpp`
#include <cstdio>
void add_ten(int* p) {
  p = p + 10;
}
int main() {
  int n = 1;
  add_ten(&n);
  std::printf("%d\n", n);
}`, [3], ['`p = ...` changes the local pointer, not what it points at.'], { line: 3, text: '  *p = *p + 10;' }, '11'),
    ],
  },

  {
    concept: 'cpp-compile-model',
    lesson: {
      mentalModel: 'C++ is built like C: every .cpp file is compiled on its own and the linker joins the results. Names live in namespaces (std:: for the library), headers need include guards, and a function defined in a header must be inline. C++ is not a superset of C: a void* needs a cast.',
      snippet: cpp`
#include <cstdio>
namespace geo {
inline double half(double v) { return v / 2; }
}
int main() {
  std::printf("%.1f\n", geo::half(5));
}`,
      gotcha: 'Never put using namespace std; in a header, and never put a non-inline function body in a header that two .cpp files include: the link fails with a duplicate symbol.',
    },
    questions: [
      po('a', 1, 'Each greeting lives in its own namespace. What does this program print?', cpp`
#include <cstdio>
namespace en { const char* hi() { return "hello"; } }
namespace fr { const char* hi() { return "salut"; } }
int main() {
  std::printf("%s %s\n", fr::hi(), en::hi());
}`, ['Both functions are called `hi`; the prefix chooses which.']),
      mcq('b', 2, 'What does an include guard (`#ifndef X`, `#define X`, `#endif`) around a header do?', [
        'It makes a second paste of the same header into one translation unit empty',
        'It stops other programs from reading the header',
        'It makes the linker ignore duplicate definitions',
        'It puts the header\'s names into their own namespace',
      ], 0, ['`#include` pastes text; think about what happens when it is pasted twice.'],
        reason('An include guard is preprocessor text: the first paste defines the macro, the second paste is skipped by #ifndef (lesson: "makes the second paste empty"). The sample in the lesson shows a header pasted twice that still compiles.')),
      mcq('c', 2, 'Does this file, which assigns the result of `std::malloc` to a `char*`, compile? Pick the best verdict.', [
        'Yes, it compiles without warnings',
        'No: a void* does not convert to char* without a cast in C++',
        'Yes, but with a warning about the missing cast',
        'It compiles but fails to link',
      ], 1, ['Compare with what the C track allowed for `malloc`.'],
        { checks: [{ code: cpp`
#include <cstdlib>
int main() {
  char* buf = std::malloc(16);
  std::free(buf);
}`, error: { line: 3, contains: 'void' } }] }, cpp`
#include <cstdlib>
int main() {
  char* buf = std::malloc(16);
  std::free(buf);
}`),
      mcq('d', 3, 'The header below is included by both `main.cpp` and `util.cpp`, and both are built into one program. What happens?', [
        'It builds and runs',
        'main.cpp does not compile: the guard hides twice',
        'util.cpp does not compile: the guard hides twice',
        'Both files compile, but the link fails because twice is defined in two files',
      ], 3, ['Include guards work within one translation unit, not across several.'],
        { checks: [{
          files: {
            'main.cpp': '#include <cstdio>\n#include "util.hpp"\nint main() {\n  std::printf("%d\\n", twice(2));\n}\n',
            'util.cpp': '#include "util.hpp"\nint thrice(int n) { return n + twice(n); }\n',
            'util.hpp': '#ifndef UTIL_HPP\n#define UTIL_HPP\nint twice(int n) { return 2 * n; }\n#endif\n',
          },
          entries: ['main.cpp', 'util.cpp'],
          error: { line: 0, contains: 'duplicate' },
        }] }, cpp`
// util.hpp
#ifndef UTIL_HPP
#define UTIL_HPP
int twice(int n) { return 2 * n; }
#endif`),
      po('e', 3, 'Names are looked up from the inside out. What does this program print?', cpp`
#include <cstdio>
namespace a {
int v = 1;
namespace b { int v = 2; int get() { return v; } }
int get() { return v; }
}
int main() {
  std::printf("%d %d %d\n", a::get(), a::b::get(), a::b::v + a::v);
}`, ['Inside a namespace, a bare name finds the closest `v` first.']),
      mcq('f', 3, 'Which statement about `<cstdio>` and `<stdio.h>` is correct?', [
        '`<cstdio>` declares `std::printf` (and may also declare `::printf`); `<stdio.h>` is the C header',
        'They are the same file',
        '`<stdio.h>` does not exist in C++',
        '`<cstdio>` declares its names only in the global namespace',
      ], 0, ['One of them is the C++ form: look at where it puts the names.'],
        reason('cppreference header/cstdio declares the names inside namespace std; the standard allows (does not require) the global names too, and <stdio.h> is the C compatibility header. The lesson sample compiles `<stdio.h>` code and `<cstdio>` code.')),
      sa('g', 4, 'Which keyword lets the same function definition appear in a header that several `.cpp` files include, without a duplicate-symbol link error?', ['inline', 'the inline keyword', 'inline keyword'], ['It is used in header-only libraries.'],
        { checks: [{
          files: {
            'main.cpp': '#include <cstdio>\n#include "calc.hpp"\nint main() {\n  std::printf("%d\\n", cube(2));\n}\n',
            'calc.cpp': '#include "calc.hpp"\nint cube4() { return cube(4); }\n',
            'calc.hpp': '#ifndef CALC_HPP\n#define CALC_HPP\ninline int cube(int n) { return n * n * n; }\n#endif\n',
          },
          entries: ['main.cpp', 'calc.cpp'],
          output: '8',
        }] }),
      mcq('h', 4, 'A project has three files, shown below with their names as comments. Which file holds the body of `Stack::push`?', [
        'stack.hpp',
        'stack.cpp',
        'main.cpp',
        'None of them: `push` has no body',
      ], 1, ['A body written outside the class names the class before the function name.'],
        { checks: [{
          files: {
            'stack.hpp': '#ifndef STACK_HPP\n#define STACK_HPP\nstruct Stack {\n  int top = 0;\n  void push(int v);\n  int size() const { return top; }\n};\n#endif\n',
            'stack.cpp': '#include "stack.hpp"\nvoid Stack::push(int v) { top += v; }\n',
            'main.cpp': '#include <iostream>\n#include "stack.hpp"\nint main() {\n  Stack s;\n  s.push(2);\n  std::cout << s.size() << std::endl;\n}\n',
          },
          entries: ['main.cpp', 'stack.cpp'],
          output: '2',
        }] }, cpp`
// stack.hpp
struct Stack {
  int top = 0;
  void push(int v);
  int size() const { return top; }
};
// stack.cpp
#include "stack.hpp"
void Stack::push(int v) { top += v; }
// main.cpp
#include "stack.hpp"
int main() {
  Stack s;
  s.push(2);
}`),
    ],
  },
];
