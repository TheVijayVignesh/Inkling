// C++ Chapter 6, part 1: headers and the ODR, CMake (reading), tooling (WP-CPP-456). Predict-output keys are filled by the build.
// CMake claims are docs-verified (not run); multi-file checks are linked and run by the build (verify.checks with files + entries).
import { cpp, po, mcq, multi, sa, fix, reason } from '../helpers.mjs';

const CMAKE_TARGET = 'https://cmake.org/cmake/help/latest/command/target_link_libraries.html';

export default [
  {
    concept: 'cpp-headers-odr',
    lesson: {
      mentalModel: 'Each .cpp is a translation unit compiled alone and joined by the linker; a header declares, one .cpp defines. The one-definition rule: a non-inline function or variable has one definition in the program, while inline functions and variables, classes and templates may repeat if identical. static or an unnamed namespace gives internal linkage, pimpl hides data, extern "C" gives C linkage. Function-local statics start on first use and die in reverse order; cross-file global order is unspecified.',
      snippet: cpp`
#include <iostream>
int a() { static int n = 10; return n++; }
int b() { static int n = 20; return n++; }
int main() {
  std::cout << a() << ' ' << b() << ' ' << a() << ' ' << b() << '\n';
}`,
      gotcha: 'A non-inline function or variable defined in a header compiles in every file and fails at link time (or misbehaves silently when the copies differ). Declare in the header and define in one .cpp, or write inline.',
    },
    questions: [
      po('a', 1, 'A function-local `static` and an ordinary local are compared. What does this program print?', cpp`
#include <iostream>
int next() { static int id = 100; return ++id; }
int plain() { int id = 100; return ++id; }
int main() {
  std::cout << next() << ' ' << next() << ' ' << plain() << ' ' << plain() << ' ' << next() << '\n';
}`, ['Only one of the two functions remembers its variable between calls.']),
      po('b', 2, 'Objects with different storage durations are destroyed when `main` ends. What does this program print?', cpp`
#include <iostream>
struct T {
  const char* n;
  ~T() { std::cout << n << ' '; }
};
T g{"global"};
int main() {
  T a{"a"};
  static T s{"static"};
  T b{"b"};
}`, ['Locals go first, in reverse order; statics and globals are destroyed in the reverse order of their construction.']),
      mcq('c', 2, 'Two `.cpp` files include `util.h`, which contains `int twice(int x) { return 2 * x; }`. Both files are compiled and linked into one program. What happens?', [
        'It links: the linker keeps one copy of `twice`',
        'It links, but `twice` may return different results in each file',
        'Compile error in the second file, because `twice` is already defined',
        'Link error: `twice` is defined twice, which breaks the one-definition rule',
      ], 3, ['Each file is compiled on its own; the clash appears when the object files meet.'],
        { checks: [{ files: { 'util.h': 'int twice(int x) { return 2 * x; }', 'a.cpp': '#include "util.h"\nint fa() { return twice(1); }', 'main.cpp': '#include "util.h"\nint fa();\nint main() { return twice(2) + fa(); }' }, entries: ['a.cpp', 'main.cpp'], error: 'duplicate symbol' }, { files: { 'util.h': 'inline int twice(int x) { return 2 * x; }', 'a.cpp': '#include "util.h"\nint fa() { return twice(1); }', 'main.cpp': '#include "util.h"\n#include <iostream>\nint fa();\nint main() { std::cout << twice(2) + fa() << \'\\n\'; }' }, entries: ['a.cpp', 'main.cpp'], output: '6' }] }),
      mcq('d', 3, 'A header is included by several `.cpp` files, and nothing in it is marked `inline`. Which content still links?', [
        '`int counter = 0;`',
        '`void log() {}`',
        '`const char* name() { return "x"; }`',
        '`struct Point { int x; };`',
      ], 3, ['Only some kinds of definition may appear in more than one translation unit.'],
        { checks: [{ files: { 'p.h': 'struct Point { int x; };', 'a.cpp': '#include "p.h"\nint fa() { Point p{2}; return p.x; }', 'main.cpp': '#include "p.h"\n#include <iostream>\nint fa();\nint main() { Point p{3}; std::cout << p.x + fa() << \'\\n\'; }' }, entries: ['a.cpp', 'main.cpp'], output: '5' }, { files: { 'p.h': 'int counter = 0;', 'a.cpp': '#include "p.h"\nint fa() { return counter; }', 'main.cpp': '#include "p.h"\nint fa();\nint main() { return counter + fa(); }' }, entries: ['a.cpp', 'main.cpp'], error: 'duplicate symbol' }], reasoning: 'cppreference definition (ODR): class types, enumerations, inline functions and variables, and templated entities may be defined in more than one translation unit if the definitions are identical; non-inline functions and variables may not.' }),
      mcq('e', 3, 'Does this code compile as C++?\n```cpp\n#include <cstdlib>\nint main() {\n  char* p = std::malloc(8);\n  std::free(p);\n}\n```', [
        'Yes: `void*` converts to any pointer type, as in C',
        'Yes, with a warning about the missing cast',
        'No: C++ will not convert `void*` implicitly; write `static_cast<char*>(std::malloc(8))`',
        'No: `malloc` does not exist in C++',
      ], 2, ['Compare the C rule for `void*`.'],
        { checks: [{ code: cpp`
#include <cstdlib>
int main() {
  char* p = std::malloc(8);
  std::free(p);
}`, error: { line: 3, contains: 'void' } }, { code: cpp`
#include <cstdlib>
int main() {
  char* p = static_cast<char*>(std::malloc(8));
  std::free(p);
}`, exit: 0 }] }),
      fix('f', 4, 'The registry must be shared, so the program should print `2`. It prints `0`. Which line is wrong?', cpp`
#include <iostream>
struct Registry { int n = 0; };
Registry get() {
  static Registry r;
  return r;
}
int main() {
  get().n++;
  get().n++;
  std::cout << get().n << '\n';
}`, [3], ['A function-local static is shared, but the function hands out a copy.'], { line: 3, text: 'Registry& get() {' }, '2'),
      mcq('g', 4, 'Does this file, which gives two overloads of `add` C linkage, compile? Pick the best verdict.', [
        'Yes: the two functions have different parameter types',
        'No: C has no overloading, so both would need the same unmangled name `add`',
        'Yes, but the linker rejects it later',
        'No: `extern "C"` may only be used on declarations, not definitions',
      ], 1, ['Mangling is what lets C++ keep overloads apart; what does `extern "C"` switch off?'],
        { checks: [{ code: cpp`
extern "C" int add(int a, int b) { return a + b; }
extern "C" double add(double a, double b) { return a + b; }
int main() {}`, error: { line: 2, contains: 'conflicting' } }] }, cpp`
extern "C" int add(int a, int b) { return a + b; }
extern "C" double add(double a, double b) { return a + b; }
int main() {}`),
    ],
  },

  {
    concept: 'cpp-cmake',
    lesson: {
      mentalModel: 'A CMakeLists.txt declares targets (add_executable, add_library) and attaches properties with target_* commands and a scope word: PRIVATE for building the target, INTERFACE for its users, PUBLIC for both. Header-only code is an INTERFACE library. enable_testing() and add_test register tests for ctest. CMAKE_BUILD_TYPE picks flags (Release adds -DNDEBUG, which disables assert), and compile_commands.json feeds editors and clang-tidy. Reading-level: the runner has no CMake.',
      snippet: cpp`
#include <iostream>
int main() { std::cout << "app\n"; }`,
      gotcha: 'Modern CMake attaches everything to a target with target_* and a scope word; global commands like include_directories leak into every target. The runner cannot run CMake, so these claims come from the CMake documentation.',
    },
    questions: [
      mcq('a', 2, 'What does the scope word `INTERFACE` mean in `target_include_directories(vec INTERFACE include)`?', [
        'Only `vec` itself uses the directory',
        'Both `vec` and the targets that link it use the directory',
        'Only the targets that link `vec` get the directory; `vec` does not use it',
        'CMake ignores the directory unless the target has sources',
      ], 2, ['A header-only library has no sources of its own to compile.'],
        { docs: 'https://cmake.org/cmake/help/latest/manual/cmake-buildsystem.7.html', claim: 'INTERFACE populates only properties for using a target; PRIVATE populates only properties for building a target; PUBLIC populates both.' }),
      mcq('b', 2, 'A library consists only of headers. Which `add_library` form describes it best?', [
        '`add_library(vec INTERFACE)`',
        '`add_library(vec STATIC)`',
        '`add_library(vec SHARED)`',
        '`add_executable(vec)`',
      ], 0, ['It compiles nothing and produces no file; it only passes usage requirements on.'],
        { docs: 'https://cmake.org/cmake/help/latest/command/add_library.html', claim: 'An INTERFACE library may specify usage requirements for dependents but does not compile sources and does not produce a library artifact on disk.' }),
      multi('c', 3, 'Select all true statements about CMake build types with GCC or Clang.', [
        'Release adds `-DNDEBUG`, so `assert` is compiled out',
        'Release keeps `assert` active, because `assert` is part of the language',
        'Debug adds `-g` so a debugger can show source lines',
        '`CMAKE_BUILD_TYPE` is how you choose the type for a Makefile or Ninja build',
        'Release uses `-O0` so the code stays easy to debug',
      ], [0, 2, 3], ['One of the false ones confuses Release with Debug.'],
        { docs: 'https://github.com/Kitware/CMake/blob/master/Modules/Compiler/GNU.cmake', claim: 'The GNU compiler module (reused for Clang) adds -g to the Debug flags and -O3 -DNDEBUG to the Release flags; CMAKE_BUILD_TYPE sets the build type for single-configuration generators such as Makefile and Ninja.' }),
      sa('d', 3, 'Which CMake variable, set to `ON`, makes CMake write `compile_commands.json`? (Give the full variable name.)', ['CMAKE_EXPORT_COMPILE_COMMANDS', '-DCMAKE_EXPORT_COMPILE_COMMANDS=ON', 'CMAKE_EXPORT_COMPILE_COMMANDS=ON'], ['It starts with CMAKE_EXPORT.'],
        { docs: 'https://cmake.org/cmake/help/latest/variable/CMAKE_EXPORT_COMPILE_COMMANDS.html', claim: 'CMAKE_EXPORT_COMPILE_COMMANDS enables output of compile commands during generation, producing compile_commands.json, and is implemented only by Makefile and Ninja generators.' }),
      mcq('e', 3, 'Where should `enable_testing()` be called so that `ctest` finds the tests?', [
        'Inside every `add_executable` call',
        'In the top-level `CMakeLists.txt` (the top-level source directory)',
        'Only in the test program\'s `main.cpp`',
        'In a function, to limit its scope',
      ], 1, ['`ctest` looks for a test file in the top-level build directory.'],
        { docs: 'https://cmake.org/cmake/help/latest/command/enable_testing.html', claim: 'enable_testing enables testing for the current directory and below, and should be called in the top-level source directory because ctest expects to find a test file in the top-level build directory.' }),
      mcq('f', 4, 'Read this `CMakeLists.txt`. Which statement is true?\n```cpp\nadd_library(vec INTERFACE)\ntarget_include_directories(vec INTERFACE include)\ntarget_compile_definitions(vec INTERFACE VEC_CHECKS=1)\nadd_executable(app main.cpp)\ntarget_link_libraries(app PRIVATE vec)\ntarget_compile_options(app PRIVATE -Wall)\nadd_executable(tool tool.cpp)\n```', [
        '`tool.cpp` is also compiled with `VEC_CHECKS=1`',
        '`vec` itself is compiled with `-Wall`',
        '`main.cpp` is compiled with `include` on its include path, `VEC_CHECKS=1` and `-Wall`',
        '`main.cpp` gets nothing from `vec`, because `app` links it as `PRIVATE`',
      ], 2, ['`PRIVATE` on the link line only says who needs `vec` to build; the `INTERFACE` lines say what its users receive.'],
        { docs: 'https://cmake.org/cmake/help/latest/manual/cmake-buildsystem.7.html', claim: 'INTERFACE populates only properties for using a target, so a target that links vec receives them; PRIVATE populates only properties for building a target.' }),
    ],
  },

  {
    concept: 'cpp-tooling',
    lesson: {
      mentalModel: 'Read warnings and errors from the first line and fix the cause. static_assert is checked at compile time, assert at run time (and it vanishes with NDEBUG); a test names a behaviour and checks it. AddressSanitizer finds memory errors, UBSan undefined behaviour and ThreadSanitizer data races; build with -g for readable reports. clang-tidy, clang-format and a short review checklist catch what warnings miss. Sanitizers and debuggers are reading-level here.',
      snippet: cpp`
#include <cassert>
#include <iostream>
int clamp(int x, int lo, int hi) { return x < lo ? lo : x > hi ? hi : x; }
int main() {
  assert(clamp(5, 0, 3) == 3);
  assert(clamp(-1, 0, 3) == 0);
  std::cout << "all passed\n";
}`,
      gotcha: 'A clean build is not a correct program, and a sanitizer only catches what a test exercises. Never put a side effect inside assert: NDEBUG removes it.',
    },
    questions: [
      mcq('a', 2, 'A test sometimes writes past the end of a heap array. Which tool reports the exact line and the allocation it came from?', [
        'ThreadSanitizer (`-fsanitize=thread`)',
        'clang-format',
        'AddressSanitizer (`-fsanitize=address`)',
        'The `-Wshadow` warning',
      ], 2, ['It detects overflows on the heap, the stack and globals, and use after free.'],
        { docs: 'https://clang.llvm.org/docs/AddressSanitizer.html', claim: 'AddressSanitizer is a fast memory error detector that finds buffer overflows on the heap, stack and globals, use-after-free, use-after-return, double-free and invalid free.' }),
      mcq('b', 2, 'The build defines `NDEBUG` (a Release build). What does `assert(x > 0)` do when `x` is `-1`?', [
        'Prints a message and aborts',
        'Nothing: the check is compiled out',
        'Throws an exception',
        'The program fails to compile',
      ], 1, ['`NDEBUG` is the switch that turns `assert` off.'],
        { checks: [{ defines: ['NDEBUG'], allowWarnings: true, code: cpp`
#include <cassert>
#include <iostream>
int main() {
  int x = -1;
  assert(x > 0);
  std::cout << "after\n";
}`, output: 'after' }, { code: cpp`
#include <cassert>
#include <iostream>
int main() {
  int x = -1;
  std::cout << "before" << std::endl;
  assert(x > 0);
  std::cout << "after\n";
}`, output: 'before', trap: 'unreachable' }] }),
      mcq('c', 2, 'Will this compile?\n```cpp\nstruct Meter {\n  int cm = 0;\n  void add(int n) { cm += n; }\n};\nint main() {\n  const Meter m;\n  m.add(5);\n}\n```', [
        'Yes: `add` changes only a member',
        'Yes, with a warning',
        'No: `add` is not marked `const`, so it cannot be called on a `const Meter`',
        'No: `const Meter m;` needs an initialiser list',
      ], 2, ['Read the receiving object and the member function qualifiers.'],
        { checks: [{ code: cpp`
struct Meter {
  int cm = 0;
  void add(int n) { cm += n; }
};
int main() {
  const Meter m;
  m.add(5);
}`, error: { line: 7, contains: 'const' } }] }),
      mcq('d', 3, '`main.cpp` calls `area(2, 3)`, declared in `shape.h`, but no `.cpp` in the build defines it. The build stops with "undefined symbol: area(int, int)". What is this, and what fixes it?', [
        'A compile error: include a different header',
        'A linker error: the definition is missing from the link, so add the `.cpp` that defines `area`',
        'A warning only: the program still runs',
        'An ODR error: remove one of the two definitions',
      ], 1, ['Compiling succeeded; the failure comes when the object files are joined.'],
        { checks: [{ files: { 'shape.h': 'int area(int w, int h);', 'main.cpp': '#include "shape.h"\nint main() { return area(2, 3); }' }, entries: ['main.cpp'], error: 'undefined symbol' }, { files: { 'shape.h': 'int area(int w, int h);', 'shape.cpp': '#include "shape.h"\nint area(int w, int h) { return w * h; }', 'main.cpp': '#include "shape.h"\n#include <iostream>\nint main() { std::cout << area(2, 3) << \'\\n\'; }' }, entries: ['main.cpp', 'shape.cpp'], output: '6' }] }),
      sa('e', 3, 'Which Clang/GCC warning flag reports a local variable that hides another variable of the same name? (Give the flag.)', ['-Wshadow', 'Wshadow', '-wshadow'], ['It is one of the flags the runner already uses.'],
        reason('The lesson, and clang\'s diagnostic reference: -Wshadow warns when a declaration shadows a local variable, parameter or member. The runner compiles with -Wshadow; the lesson\'s first sample triggers it.')),
      fix('f', 4, 'The test table should pass, so the program should print `ok`. It prints `FAIL`. Which line holds the bug?', cpp`
#include <iostream>
struct Case { int x, lo, hi, want; };
int clamp(int x, int lo, int hi) { return x < lo ? lo : x > hi ? lo : x; }
int main() {
  const Case cases[] = {{5, 0, 3, 3}, {-1, 0, 3, 0}, {2, 0, 3, 2}};
  int bad = 0;
  for (const Case& c : cases)
    if (clamp(c.x, c.lo, c.hi) != c.want) ++bad;
  std::cout << (bad == 0 ? "ok" : "FAIL") << '\n';
}`, [3], ['The first case expects the upper bound, 3.'], { line: 3, text: 'int clamp(int x, int lo, int hi) { return x < lo ? lo : x > hi ? hi : x; }' }, 'ok'),
      multi('g', 4, 'In a code review, which of these lines would the lesson\'s checklist flag? Select all that apply.', [
        '`Widget* w = new Widget(3);` in a function body',
        '`const auto& name = w.name();`',
        '`int bytes = (int)len;`',
        '`enum class Mode { Fast, Slow };`',
        '`void draw() override;`',
        '`using namespace std;` in `util.hpp`',
      ], [0, 2, 5], ['The checklist forbids a naked `new`, C casts, and `using namespace` in headers.'],
        reason('The lesson checklist: no naked new, const by default, override on overrides, no using namespace in headers, enum class, RAII for every resource, no C casts. Lines 0, 2 and 5 break it; lines 1, 3 and 4 follow it.')),
    ],
  },
];
