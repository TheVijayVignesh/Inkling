// C++ Chapter 6, part 1: headers and the ODR, CMake (reading), tooling (WP-CPP-456). Multi-file samples are compiled and linked
// by build-stage1.mjs from `files`; the code shown in the lesson is the same files, joined with a comment line per file.
// CMake text cannot be run: those parts show the CMakeLists.txt and the build verifies the C++ project it describes.
import { cpp, guess, explain, explainErr, watch, gotcha, recap, cppref, cpg, link } from '../helpers.mjs';

/** Shows several files as one code block and verifies them as a program: [displayedCode, verifySpec]. */
const project = (files, expect, show = Object.keys(files)) => [
  show.map((n) => (n.startsWith('//') ? n : `// ${n}\n${files[n].replace(/\n$/, '')}`)).join('\n'),
  { files, entries: Object.keys(files).filter((n) => n.endsWith('.cpp')), ...expect },
];
const mfExplain = (title, text, files, expect, show) => {
  const [code, verify] = project(files, expect, show);
  return explain(title, text, code, verify);
};

export const sources = {
  'cpp-headers-odr': [
    cppref('cpp/language/definition', 'Definitions and the one-definition rule'),
    cppref('cpp/language/inline', 'inline specifier'),
    cppref('cpp/language/storage_duration', 'Storage duration (function-local statics)'),
    cppref('cpp/language/language_linkage', 'Language linkage (extern "C")'),
  ],
  'cpp-cmake': [
    link('CMake: target_link_libraries', 'https://cmake.org/cmake/help/latest/command/target_link_libraries.html'),
    link('CMake: add_library (INTERFACE libraries)', 'https://cmake.org/cmake/help/latest/command/add_library.html'),
    link('CMake: CMAKE_BUILD_TYPE', 'https://cmake.org/cmake/help/latest/variable/CMAKE_BUILD_TYPE.html'),
    link('CMake: CMAKE_EXPORT_COMPILE_COMMANDS', 'https://cmake.org/cmake/help/latest/variable/CMAKE_EXPORT_COMPILE_COMMANDS.html'),
  ],
  'cpp-tooling': [
    link('Clang: AddressSanitizer', 'https://clang.llvm.org/docs/AddressSanitizer.html'),
    link('Clang: ThreadSanitizer', 'https://clang.llvm.org/docs/ThreadSanitizer.html'),
    link('Clang: UndefinedBehaviorSanitizer', 'https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html'),
    cppref('cpp/error/assert', 'assert (and NDEBUG)'),
  ],
};

const GREET = {
  'greet.h': '#pragma once\nconst char* greet();',
  'greet.cpp': '#include "greet.h"\nconst char* greet() { return "hello"; }',
  'main.cpp': '#include "greet.h"\n#include <iostream>\nint main() { std::cout << greet() << \'\\n\'; }',
};

export default {
  // ---------------------------------------------------------------- headers and the ODR
  'cpp-headers-odr': [
    guess(
      'What does this program print?',
      cpp`
#include <iostream>
int a() { static int n = 10; return n++; }
int b() { static int n = 20; return n++; }
int main() {
  std::cout << a() << ' ' << b() << ' ' << a() << ' ' << b() << '\n';
}`,
      ['10 20 10 20', '10 20 11 21', '10 20 11 20'],
      1,
      '10 20 11 21',
      'A function-local `static` is created and initialised once, the first time control reaches it, and keeps its value between calls. `a` and `b` each have their own `n`, so the sequence is 10 20 11 21.',
    ),
    mfExplain(
      'Declaration, definition and what a header holds',
      "Each `.cpp` file is compiled alone (a translation unit) and the linker joins the results. A header holds declarations (`const char* greet();`): promises that some file defines the function. Exactly one `.cpp` holds the definition. `#pragma once` (or an include guard) stops a header being pasted twice into one unit, which would define a class twice. Include what you use, and forward-declare (`class Widget;`) when a header only needs a pointer or reference.",
      { ...GREET },
      { output: 'hello' },
      ['greet.h', 'greet.cpp', 'main.cpp'],
    ),
    mfExplain(
      'The one-definition rule, and inline',
      "A program may define each non-inline function and variable once. `twice` below is defined in a header that two `.cpp` files include, so both object files contain it and the linker reports a duplicate symbol. The standard calls this an ODR violation and does not require a diagnostic. Fixes: declare in the header and define in one `.cpp`, or write `inline`, which allows identical definitions in every unit that uses it. Classes, templates, `constexpr` functions and C++17 `inline` variables may also repeat.",
      {
        'twice.h': 'int twice(int x) { return 2 * x; }',
        'a.cpp': '#include "twice.h"\nint fa() { return twice(1); }',
        'main.cpp': '#include "twice.h"\nint fa();\nint main() { return twice(2) + fa(); }',
      },
      { error: { line: 0, contains: 'duplicate symbol' } },
    ),
    mfExplain(
      'Internal linkage: static and anonymous namespaces',
      "A name with internal linkage belongs to one translation unit, so two files may each have their own `id` without clashing. Write `static` before a function or variable, or put it in an unnamed namespace, which also works for types. Both files below define `id` with different bodies; each call goes to its own unit's `id`, so the answers are 1 and 2. In a header, write `inline constexpr int limit = 100;` for a constant that every file shares.",
      {
        'a.cpp': 'namespace { int id() { return 1; } }\nint fa() { return id(); }',
        'b.cpp': 'static int id() { return 2; }\nint fb() { return id(); }',
        'main.cpp': '#include <iostream>\nint fa();\nint fb();\nint main() { std::cout << fa() << fb() << \'\\n\'; }',
      },
      { output: '12' },
    ),
    mfExplain(
      'Cutting dependencies: the pimpl idiom',
      "A private member that mentions another library forces every includer to include it too. The pimpl idiom hides the data in a struct declared in the header and defined in the `.cpp`; the class holds a `unique_ptr` to it. Define the destructor in the `.cpp` too: `unique_ptr` needs the complete type where it deletes. Callers recompile only when `widget.h` changes, not when the hidden part does. The cost is one allocation and one indirection.",
      {
        'widget.h': '#include <memory>\nclass Widget {\n public:\n  Widget();\n  ~Widget();\n  int value() const;\n private:\n  struct Impl;\n  std::unique_ptr<Impl> p_;\n};',
        'widget.cpp': '#include "widget.h"\nstruct Widget::Impl { int v = 7; };\nWidget::Widget() : p_(new Impl) {}\nWidget::~Widget() = default;\nint Widget::value() const { return p_->v; }',
        'main.cpp': '#include "widget.h"\n#include <iostream>\nint main() { Widget w; std::cout << w.value() << \'\\n\'; }',
      },
      { output: '7' },
      ['widget.h', 'widget.cpp', '// main.cpp: Widget w; std::cout << w.value();'],
    ),
    explain(
      'extern "C", mangling and calling C',
      "To allow overloads, a C++ compiler encodes the parameter types into each symbol name (name mangling). `extern \"C\"` gives a function C language linkage, so `extern \"C\"` functions cannot be overloaded: the plain C name and calling convention, so C code can call it and C++ can pass it as a callback. C++ is not a superset of C: `malloc` returns `void*`, which C++ will not convert implicitly, so write `static_cast<char*>(std::malloc(n))`. Libraries must also agree on the standard library: libc++ puts its names in a versioned inline namespace (`std::__2` in this runner, visible in the mangled name of `std::string`), so a library built against another standard library has different types.",
      cpp`
#include <cstdlib>
#include <cstring>
#include <iostream>
#include <string>
extern "C" int cmp_int(const void* a, const void* b) {
  return *static_cast<const int*>(a) - *static_cast<const int*>(b);
}
int main() {
  int v[] = {3, 1, 2};
  std::qsort(v, 3, sizeof v[0], cmp_int);
  char* p = static_cast<char*>(std::malloc(4));
  std::strcpy(p, "ab");
  std::string s = "xyz";
  std::cout << v[0] << v[1] << v[2] << ' ' << std::strlen(p) << std::strlen(s.c_str()) << '\n';
  std::free(p);
}`,
      { output: '123 23' },
    ),
    explain(
      'Static initialisation and destruction order',
      "Global objects in one file are created in order, but across files the order is unspecified: a global in `a.cpp` may use one from `b.cpp` before it exists (the static initialisation order fiasco). The fix is a function-local static, created on first use (thread-safe since C++11). Statics are destroyed in reverse order of their construction, at program exit. Globals also make tests harder, because state survives from one test to the next.",
      cpp`
#include <iostream>
struct Log {
  Log() { std::cout << "Log+ "; }
  ~Log() { std::cout << "Log- "; }
};
Log& log() {
  static Log l;
  return l;
}
int main() {
  std::cout << "start ";
  log();
  log();
  std::cout << "end ";
}`,
      { output: 'start Log+ end Log-' },
    ),
    watch('Watch the counters: the first `a()` creates `a`\'s static `n` at 10 and leaves it at 11; `b` has its own. The output is 10 20 11 21, and neither static is created again.'),
    gotcha("A function defined in a header without `inline`, and a variable defined in a header without `inline`, compile fine in each file and fail at link time, or silently misbehave when the two definitions differ. Put definitions in a `.cpp`, or mark them `inline`. Coming from C: the C rules are the same, and `static` still means internal linkage at file scope; the C++ addition is the anonymous namespace. In older code you will see `static` constants and include guards (`#ifndef FOO_H`) where `inline constexpr` and `#pragma once` do the job."),
    recap(
      'A header declares, one `.cpp` defines; `#pragma once` and forward declarations keep includes small.',
      'The ODR: one definition of each non-inline function or variable; `inline`, classes and templates may repeat if identical.',
      '`static` or an unnamed namespace gives internal linkage; pimpl hides data; `extern "C"` gives C linkage.',
      'Function-local statics start on first use and die in reverse order; cross-file global order is unspecified.',
    ),
  ],

  // ---------------------------------------------------------------- CMake
  'cpp-cmake': [
    {
      kind: 'guess',
      prompt: 'The library target `greet` declares `target_include_directories(greet PUBLIC include)`. The executable `app` also needs that include directory. What does `app` have to say?',
      choices: [
        '`target_link_libraries(app PRIVATE greet)`: linking brings the PUBLIC include directory along',
        'Nothing: every target sees every include directory',
        '`include_directories(include)` copied into `app`\'s file',
        '`add_dependencies(app greet)`: it only orders the build and changes no include path',
      ],
      correct: 0,
      reveal: 'Linking to a target also applies its usage requirements. `PUBLIC` on `greet` means the include directory is used to build `greet` and is passed to everything that links it.',
      verify: { reasoning: 'CMake target_link_libraries and cmake-buildsystem (usage requirements): PUBLIC populates both the build and the usage properties, and linked targets propagate their INTERFACE properties to the consumer. add_dependencies only orders the build.' },
    },
    explain(
      'A project is a set of targets',
      "A `CMakeLists.txt` describes targets, not compiler commands. `add_executable(app main.cpp)` makes a program, `target_compile_features(app PRIVATE cxx_std_20)` asks for C++20, and `project(demo CXX)` names the project. You build out of source: `cmake -S . -B build`, then `cmake --build build`. CMake generates the real build files (Makefiles or Ninja) in `build`, so the source tree stays clean and you can keep several builds. The sample's C++ file is compiled by the runner as written.",
      cpp`
cmake_minimum_required(VERSION 3.20)
project(demo CXX)
add_executable(app main.cpp)
target_compile_features(app PRIVATE cxx_std_20)`,
      { files: { 'main.cpp': '#include <iostream>\nint main() { std::cout << "app\\n"; }' }, entries: ['main.cpp'], output: 'app' },
    ),
    explain(
      'Libraries and visibility',
      "`add_library(greet greet.cpp)` makes a library. Each `target_*` command takes a scope word. `PRIVATE`: only for building this target. `PUBLIC`: for building it and for everything that links it. `INTERFACE`: only for those that link it. So `target_link_libraries(app PRIVATE greet)` links `greet` into `app` and, because the include directory is `PUBLIC`, lets `main.cpp` find `greet.h`. Use `PRIVATE` unless a header you ship needs the dependency.",
      cpp`
add_library(greet greet.cpp)
target_include_directories(greet PUBLIC ${'$'}{CMAKE_CURRENT_SOURCE_DIR})
target_compile_definitions(greet PRIVATE GREET_BUILD)
add_executable(app main.cpp)
target_link_libraries(app PRIVATE greet)`,
      { files: GREET, entries: ['greet.cpp', 'main.cpp'], output: 'hello' },
    ),
    explain(
      'Header-only libraries, options and tests',
      "A header-only library compiles nothing, so it is an `INTERFACE` library: `add_library(vec INTERFACE)` with usage requirements only. `option(BUILD_TESTS \"Build tests\" ON)` adds a switch you set with `-DBUILD_TESTS=OFF`. `enable_testing()` in the top-level file and `add_test(NAME ... COMMAND ...)` register tests that `ctest` runs; the test program links the library like any user. `add_subdirectory(dir)` pulls in another folder's `CMakeLists.txt`.",
      cpp`
add_library(vec INTERFACE)
target_include_directories(vec INTERFACE ${'$'}{CMAKE_CURRENT_SOURCE_DIR})
option(BUILD_TESTS "Build tests" ON)
if(BUILD_TESTS)
  enable_testing()
  add_executable(vec_test test.cpp)
  target_link_libraries(vec_test PRIVATE vec)
  add_test(NAME vec_test COMMAND vec_test)
endif()`,
      { files: { 'vec.h': 'inline int vsum(int a, int b) { return a + b; }', 'test.cpp': '#include "vec.h"\n#include <cassert>\n#include <iostream>\nint main() { assert(vsum(2, 3) == 5); std::cout << "ok\\n"; }' }, entries: ['test.cpp'], output: 'ok' },
    ),
    explain(
      'Build types, compile_commands.json and finding libraries',
      "`-DCMAKE_BUILD_TYPE=Debug` or `Release` picks the flag set. For GCC and Clang, Debug adds `-g`; Release adds `-O3 -DNDEBUG`; RelWithDebInfo adds `-O2 -g -DNDEBUG`. `NDEBUG` switches `assert` off, so a Release build checks less. `-DCMAKE_EXPORT_COMPILE_COMMANDS=ON` writes `compile_commands.json`, the list of compiler commands that editors and clang-tidy read. `find_package` locates installed libraries; `FetchContent` downloads one at configure time; Ninja is a faster build tool than Make.",
      undefined,
      undefined,
    ),
    explain(
      'Why builds are slow, and what helps',
      "Every `.cpp` that includes a header compiles it again, and every template is instantiated per unit, so heavy headers multiply build time. Remedies: forward declarations and pimpl to include less, `extern template` to stop re-instantiating a template you instantiate once, precompiled headers, unity builds (several `.cpp` in one unit), `-ftime-trace` to see where Clang spends time, and keeping header-only code small. LTO (link-time optimisation) still obeys the ODR: two different definitions of one inline function stay a bug.",
      undefined,
      undefined,
    ),
    watch('Watch what links to what: `app` links `greet` privately, so nothing links `app`; `greet`\'s public include directory still reaches `app`\'s compile. The sample below is one C++ file and prints `app`; the CMake file only decides how such files are built.'),
    gotcha("Old CMake sets global flags with `include_directories` and `link_libraries`, which leak into every target; modern CMake attaches everything to a target with `target_*` and a scope word. Never edit generated files in `build`. Do not put `-std=` in `CMAKE_CXX_FLAGS`; ask with `target_compile_features`. This lesson is reading-level: the runner has no CMake, so the claims come from the CMake documentation linked below."),
    recap(
      'A `CMakeLists.txt` declares targets (`add_executable`, `add_library`) and attaches properties with `target_*`.',
      '`PRIVATE` is for building the target, `INTERFACE` for its users, `PUBLIC` for both; header-only code is an `INTERFACE` library.',
      '`enable_testing()` and `add_test` register tests for `ctest`; `option()` makes switches.',
      'Build types set flags (Release adds `-DNDEBUG`, which disables `assert`); `compile_commands.json` feeds editors and clang-tidy.',
    ),
  ],

  // ---------------------------------------------------------------- tooling
  'cpp-tooling': [
    guess(
      'What does this program print?',
      cpp`
#include <cassert>
#include <iostream>
int clamp(int x, int lo, int hi) { return x < lo ? lo : x > hi ? hi : x; }
int main() {
  assert(clamp(5, 0, 3) == 3);
  assert(clamp(-1, 0, 3) == 0);
  std::cout << "all passed\n";
}`,
      ['all passed', 'Nothing: `assert` stops the program', 'It does not compile'],
      0,
      'all passed',
      'Both conditions are true, so neither `assert` does anything and the program reaches the print. A false `assert` would print a diagnostic and abort.',
    ),
    explain(
      'Warnings are the cheapest tool',
      "The runner compiles with `-Wall -Wextra -Wpedantic -Wshadow`. Read each warning: the file, line, the message and the flag in brackets at its end. Typical ones: unused variable, a local that hides another (`-Wshadow`), a comparison between signed and unsigned, a missing `return`. Fix the cause instead of silencing it. Other flags worth knowing: `-Wconversion` (narrowing), `-Wold-style-cast`, `-Wnon-virtual-dtor`, `-Woverloaded-virtual`. `-Werror` makes warnings errors: good in CI, annoying while you write.",
      cpp`
#include <iostream>
int main() {
  int n = 1;
  {
    int n = 2;
    std::cout << n;
  }
  std::cout << n << '\n';
}`,
      { allowWarnings: true, output: '21' },
    ),
    explainErr(
      'Reading a compiler error',
      "Start at the first error, not the last: later ones are often fallout. The message gives `file:line:column: error: text`. Learn the common texts. \"no matching function for call\": nothing fits the arguments; read the \"candidate\" notes. \"cannot bind non-const lvalue reference\": a temporary went to `T&`. \"discards qualifiers\" or \"is not marked const\": a non-`const` member was called on a `const` object (line 8 below). \"use of deleted function\", \"incomplete type\", \"undefined symbol\" (GNU ld says \"undefined reference to\"; a linker error: declared, never defined).",
      cpp`
struct Counter {
  int n = 0;
  void inc() { ++n; }
  int get() const { return n; }
};
int main() {
  const Counter c;
  c.inc();
  return c.get();
}`,
      8,
      'const',
    ),
    explain(
      'assert, static_assert and tests as a specification',
      "`static_assert(cond, \"msg\")` is checked by the compiler; `assert(cond)` is checked when the program runs and disappears when `NDEBUG` is defined (Release builds). Neither replaces error handling for bad input. A test is a specification that runs: its name states a behaviour (`TEST(Clamp, ReturnsHighBound)` in GoogleTest, `TEST_CASE` with `REQUIRE` in Catch2) and the body checks it. Table-driven tests loop over cases; add a test that fails before a bug fix and passes after it.",
      cpp`
#include <iostream>
struct Case { int x, lo, hi, want; };
int clamp(int x, int lo, int hi) { return x < lo ? lo : x > hi ? hi : x; }
int main() {
  static_assert(sizeof(int) >= 2);
  const Case cases[] = {{5, 0, 3, 3}, {-1, 0, 3, 0}, {2, 0, 3, 2}};
  int bad = 0;
  for (const Case& c : cases)
    if (clamp(c.x, c.lo, c.hi) != c.want) ++bad;
  std::cout << (bad == 0 ? "ok" : "FAIL") << '\n';
}`,
      { output: 'ok' },
    ),
    explain(
      'Sanitizers, debuggers and static analysis',
      "Sanitizers instrument a build to catch bugs at run time. `-fsanitize=address` finds heap, stack and global overflows, use after free and double free, at about twice the run time. `-fsanitize=undefined` catches signed overflow, null and misaligned access, and out-of-range shifts. `-fsanitize=thread` finds data races, at 5 to 15 times the time. Build with `-g` and `-fno-omit-frame-pointer` for readable stack traces. A debugger (gdb or lldb) gives breakpoints, backtraces and watchpoints. The runner has none of these: this part is reading-level.",
      undefined,
      undefined,
    ),
    explain(
      'clang-tidy, clang-format and a review checklist',
      "`clang-tidy` is a static analyser with check groups (`bugprone-*`, `modernize-*`, `performance-*`, `cppcoreguidelines-*`) read from a `.clang-tidy` file; `// NOLINT` silences one line and needs a reason. `clang-format` fixes layout so reviews are about meaning. A review checklist: no naked `new`, `const` by default, `override` on overrides, no `using namespace` in headers, `enum class`, RAII for every resource, no C casts, `std::array` or `span` over C arrays, `[[nodiscard]]` on results that matter.",
      cpp`
#include <iostream>
using namespace std;
struct Base {
  virtual ~Base() = default;
  virtual void f() { cout << "base "; }
};
struct Derived : Base { void f() override { cout << "derived "; } };
int main() {
  Base* b = new Derived;
  b->f();
  delete b;
  cout << (double)3 / 2 << endl;
}`,
      { output: 'derived 1.5' },
    ),
    watch('Watch the test: both conditions hold, so neither `assert` fires and the program reaches the print. With `NDEBUG` defined the asserts would not even be compiled. It prints `all passed`.'),
    gotcha("A clean build is not a correct program: warnings catch suspicious code, not wrong logic, and sanitizers only catch what a test exercises. `assert` with a side effect, `assert(i++ < n)`, changes the program when `NDEBUG` removes it. In older code you will see `-Wall` alone as \"all warnings\" (it is not), hand-rolled `#ifdef DEBUG` checks, `printf` debugging, and tests run by eye. The review sample above is correct C++ that a checklist would still mark."),
    recap(
      'Read warnings and errors from the first line; fix the cause, and know the usual texts (no matching function, discards qualifiers, undefined symbol).',
      '`static_assert` is compile time, `assert` is run time and vanishes with `NDEBUG`; a test names a behaviour and checks it.',
      'ASan finds memory errors, UBSan undefined behaviour, TSan data races; build with `-g` for readable reports.',
      'clang-tidy, clang-format and a short review checklist catch the habits warnings miss.',
    ),
  ],
};
