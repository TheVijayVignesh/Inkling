// cpp-s3-smallvec: a header-only small-buffer vector with raw storage (writing a container correctly).
const PRE = '#include <iostream>\n#include <vector>\n#include "small_vector.hpp"\n#include "tracked.hpp"\nint main() {\n';
const probe = (body) => ({ entries: ['probe.cpp'], files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' } });
const tp = (file, from) => ({ file, from, to: `${from}\n        puts("\\n@@trace ${/(\w+)\(/.exec(from)[1]}");` });
const OUT = `size 5 capacity 8 inline no
copy 6 original 5
moved 2 source 0
safe copies 0 moves 2
risky copies 2 moves 0
live 0
checks 4 failed 0`;

export default {
  id: 'cpp-s3-smallvec',
  stage: 3,
  sizeTier: 'medium',
  build: { entries: ['main.cpp'], std: 'c++23' },
  run: { output: OUT },
  briefing: {
    about: 'A header-only small-buffer vector. `SmallVector<T, N>` keeps up to N elements inside the object, in an aligned byte array, and moves to a heap block when it grows past N. It manages the storage by hand: elements are created with `std::construct_at` and ended with `std::destroy`, and the class has its own copy and move operations and destructor. Growth moves the elements with `std::move_if_noexcept` and builds a new element before moving the old ones. `tracked.hpp` has an element type that counts copies and moves and whether its move is `noexcept`, and `check.hpp` is a tiny test macro. `main.cpp` runs a short scenario. `CMakeLists.txt` declares an `INTERFACE` library.',
    files: [
      { path: 'small_vector.hpp', role: 'The SmallVector class template.' },
      { path: 'tracked.hpp', role: 'Tracked<NoexceptMove>: counts copies, moves and live objects; Safe and Risky aliases.' },
      { path: 'check.hpp', role: 'A CHECK macro that counts passes and failures.' },
      { path: 'main.cpp', role: 'A scenario: spill to the heap, copy, move and count copies of Safe and Risky elements.' },
    ],
    lessons: ['cpp-class-templates', 'cpp-copy', 'cpp-move', 'cpp-exception-safety', 'cpp-iterators', 'cpp-object-model', 'cpp-cmake', 'cpp-headers-odr'],
    lookFor: [
      'Where an element is created and where it ends, and which members own the raw storage.',
      'Which special member functions the class defines, and what each does when the other vector is itself.',
      'The two places that move elements to a new block, and whether they treat a throwing move the same way.',
      'Why `grow_and_emplace` builds the new element first.',
      'How `CMakeLists.txt` describes a library with no source files.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'ordered_trace',
      concepts: ['cpp-class-templates', 'cpp-object-model'],
      file: 'main.cpp',
      prompt: 'List the functions that start in the first part of the scenario, in the order each first starts: the entry point, the two levels that append an element, the function that grows when full, the raw allocator, the capacity-reserving function that the copy needs, the function that moves elements to a bigger block, and the function that steals or moves another vector\'s contents.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'small_vector.hpp', name: 'push_back' }, { file: 'small_vector.hpp', name: 'emplace_back' }, { file: 'small_vector.hpp', name: 'grow_and_emplace' }, { file: 'small_vector.hpp', name: 'allocate' }, { file: 'small_vector.hpp', name: 'reserve' }, { file: 'small_vector.hpp', name: 'relocate' }, { file: 'small_vector.hpp', name: 'take' }] },
      hints: ['The fifth push does not fit in the four inline slots.'],
      difficulty: 4,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            { file: 'main.cpp', from: 'int main() {', to: 'int main() {\n    puts("\\n@@trace main");' },
            { file: 'small_vector.hpp', from: '#include <cstddef>', to: '#include <cstddef>\n#include <cstdio>' },
            { file: 'small_vector.hpp', from: '    void push_back(const T& value) { emplace_back(value); }', to: '    void push_back(const T& value) {\n        puts("\\n@@trace push_back");\n        emplace_back(value);\n    }' },
            { file: 'small_vector.hpp', from: '    void push_back(T&& value) { emplace_back(std::move(value)); }', to: '    void push_back(T&& value) {\n        puts("\\n@@trace push_back");\n        emplace_back(std::move(value));\n    }' },
            tp('small_vector.hpp', '    T& emplace_back(Args&&... args) {'),
            tp('small_vector.hpp', '    T& grow_and_emplace(Args&&... args) {'),
            tp('small_vector.hpp', '    static T* allocate(std::size_t count) {'),
            tp('small_vector.hpp', '    void reserve(std::size_t wanted) {'),
            tp('small_vector.hpp', '    void relocate(std::size_t new_capacity) {'),
            tp('small_vector.hpp', '    void take(SmallVector&& other) noexcept(std::is_nothrow_move_constructible_v<T>) {'),
          ],
        },
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['cpp-move', 'cpp-exception-safety'],
      file: 'main.cpp',
      prompt: 'An element type has a move constructor that is not noexcept, and a copy constructor. When a vector of it is asked for more room with an explicit capacity, its elements are moved to the new block instead of copied, although the other growth path copies them. Click the line that causes it.',
      answerKey: { file: 'small_vector.hpp', range: [128, 128] },
      hints: ['One growth path wraps the element in a function that chooses between copying and moving.'],
      difficulty: 4,
      verify: {
        fix: { file: 'small_vector.hpp', line: 128, text: '            std::construct_at(fresh + i, std::move_if_noexcept(data_[i]));' },
        check: { ...probe('    Risky::reset();\n    SmallVector<Risky, 2> r;\n    r.emplace_back(1);\n    r.emplace_back(2);\n    r.reserve(10);\n    std::cout << Risky::copies << " " << Risky::moves << "\\n";'), output: '2 0' },
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['cpp-move', 'cpp-class-templates', 'cpp-exception-safety'],
      file: 'small_vector.hpp',
      prompt: 'What does `std::is_nothrow_move_constructible_v<SmallVector<Risky, 4>>` evaluate to, and what decides it?',
      choices: [
        'true: the move constructor of a class template is always noexcept.',
        'false: the move constructor is declared noexcept(std::is_nothrow_move_constructible_v<T>), and the move constructor of Risky can throw.',
        'true: the constructor only steals pointers, which cannot throw.',
        'false: SmallVector has no move constructor, only a copy constructor.',
      ],
      answerKey: { correct: 1 },
      hints: ['Read the exception specification on the move constructor and on take.'],
      difficulty: 5,
      verify: {
        checks: [
          { ...probe('    std::cout << std::is_nothrow_move_constructible_v<SmallVector<Risky, 4>> << std::is_nothrow_move_constructible_v<SmallVector<Safe, 4>> << "\\n";'), output: '01' },
        ],
        reasoning: 'Docs-verified consequence, not run here: a std::vector built with exceptions enabled uses std::move_if_noexcept when it reallocates (cppreference, std::vector::push_back and std::move_if_noexcept), so it would copy SmallVector<Risky, 4>. The runner builds with -fno-exceptions, where libc++ moves, so the build does not show it.',
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['cpp-lifetime', 'cpp-class-templates'],
      file: 'main.cpp',
      prompt: 'A full vector is asked to append a reference to one of its own elements, as in `v.push_back(v[0])`. Why does the growing function construct the new element before it moves the old ones?',
      choices: [
        'Constructing first is faster, because the new slot is cold.',
        'It avoids calling the destructor of the moved-from elements.',
        'The standard requires a vector to construct elements in reverse order.',
        'The argument may refer to an element of the old block. The old block is destroyed and freed after the move, so the new element has to be built from it first.',
      ],
      answerKey: { correct: 3 },
      hints: ['Where does `v[0]` live while the new block is being filled?'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    SmallVector<int, 2> v;\n    v.push_back(7);\n    v.push_back(8);\n    v.push_back(v[0]);\n    std::cout << v[2] << " " << v.capacity() << "\\n";'), output: '7 4' },
        ],
      },
    },
    {
      key: 'q5',
      type: 'free_text',
      concepts: ['cpp-copy', 'cpp-lifetime'],
      file: 'small_vector.hpp',
      task: 'explain-file',
      prompt: 'After `v = v;` a vector that held three elements is empty. Explain the root cause in the owner and lifetime terms of this class, say why `v = std::move(v);` does not have the same problem, give the smallest fix, and describe a regression test with a neighbouring case that must not change.',
      rubric: [
        { id: 'cause', point: 'Copy assignment calls clear() first; when other is the same object, its elements are destroyed and its size is zero, so the copy that follows copies nothing and the vector ends empty.', weight: 3 },
        { id: 'owner', point: 'The source and the destination are the same owner of the same storage; the function destroys the source before reading it (an aliasing problem).', weight: 2 },
        { id: 'move', point: 'The move assignment starts with `if (this != &other)`, so a self-move does nothing.', weight: 1 },
        { id: 'fix', point: 'Return early when `this == &other` (or copy into a temporary and swap).', weight: 2 },
        { id: 'test', point: 'Test: a vector with 1, 2, 3 assigned to itself keeps size 3 and the same values; neighbour: assigning a different vector still replaces the contents.', weight: 2 },
      ],
      hints: [],
      difficulty: 5,
      verify: {
        evidence: {
          cause: 'small_vector.hpp:40-46 operator=(const&) starts with clear(); a probe run printed "0" for the size after `v = v;`.',
          owner: 'clear() at small_vector.hpp:41 sets size_ to 0 and destroys the elements that other.begin() and other.end() would then span.',
          move: 'small_vector.hpp:48-55 wraps the body in `if (this != &other)`.',
          fix: 'A guard line before clear() fixes it; copy-and-swap is the alternative.',
          test: 'The probe run also printed 0 for the size of a vector assigned from an empty one, showing that different-object assignment goes through the same path.',
        },
      },
    },
    {
      key: 'q6',
      type: 'free_text',
      concepts: ['cpp-cmake', 'cpp-class-templates', 'cpp-headers-odr'],
      file: 'small_vector.hpp',
      task: 'codebase-summary',
      prompt: 'Summarise this project for a new teammate: how it is built and what kind of CMake target the library is, how the storage of a SmallVector works, how elements are created and ended, and what the other two headers are for.',
      rubric: [
        { id: 'cmake', point: 'CMakeLists.txt declares an INTERFACE library (header-only: include directory and C++23 feature, no sources) and a smallvec_demo executable from main.cpp that links it.', weight: 2 },
        { id: 'storage', point: 'Up to N elements live in an aligned byte array inside the object; beyond that the data pointer points to a heap block from operator new, and capacity doubles.', weight: 3 },
        { id: 'lifetime', point: 'Elements are created with construct_at and ended with destroy/destroy_at; the destructor ends the elements and frees the block; copy, move and destructor are all user-defined (rule of five).', weight: 3 },
        { id: 'helpers', point: 'tracked.hpp counts copies, moves and live objects, with a Safe and a Risky (throwing move) variant; check.hpp is a counting CHECK macro; main.cpp uses both.', weight: 2 },
      ],
      hints: [],
      difficulty: 3,
      verify: {
        evidence: {
          cmake: 'CMakeLists.txt:8-14 add_library(smallvec INTERFACE), target_include_directories, target_compile_features, add_executable, target_link_libraries.',
          storage: 'small_vector.hpp:173-176 data_, size_, capacity_, inline_; allocate at 109-111; grow_and_emplace doubles capacity.',
          lifetime: 'small_vector.hpp:62-70 and 139-155 construct_at; 80-83 clear destroys; 57-60 destructor; operators at 21-55.',
          helpers: 'tracked.hpp and check.hpp; main.cpp:1-5 includes them and prints their counters.',
        },
      },
    },
  ],
};
