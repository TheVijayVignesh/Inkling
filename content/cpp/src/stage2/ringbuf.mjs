// cpp-s2-ringbuf: a header-only fixed-capacity ring buffer with a forward iterator.
const PRE = '#include <iostream>\n#include "ring.hpp"\nint main() {\n';
const probe = (body) => ({ files: { 'probe.cpp': PRE + body + '    return 0;\n}\n' }, entries: ['probe.cpp'] });
const tp = (file, from) => ({ file, from, to: `${from}\n    puts("\\n@@trace ${/(\w+)\(/.exec(from)[1]}");` });

export default {
  id: 'cpp-s2-ringbuf',
  stage: 2,
  sizeTier: 'small',
  build: { entries: ['main.cpp'], std: 'c++23' },
  run: { output: 'size 4 front 3\nitems: 3 4 5 6\npopped 3 left 3\nsnapshot 1 copies 4 moves 0' },
  briefing: {
    about: 'A header-only ring buffer: a queue with a fixed capacity N that keeps its elements in a `std::array` and wraps around. `push` appends and, when the buffer is full, overwrites the oldest element. `pop_front` hands the oldest element out as a `std::optional`. A nested `const_iterator` walks the elements from oldest to newest. `main.cpp` also defines `Tracked`, a type that counts how often it is copied and moved.',
    files: [
      { path: 'ring.hpp', role: 'The RingBuffer class template and its const_iterator.' },
      { path: 'main.cpp', role: 'The Tracked counting type and a short demonstration.' },
    ],
    lessons: ['cpp-class-templates', 'cpp-iterators', 'cpp-copy', 'cpp-move', 'cpp-vocab-types'],
    lookFor: [
      'How a logical position (0 is the oldest) becomes an index into the array.',
      'What the iterator stores, and what that means after the buffer changes.',
      'Which special member functions `RingBuffer` declares, and what the compiler therefore writes for it.',
      'Which of `data_` slots a copy of the buffer touches.',
    ],
  },
  questions: [
    {
      key: 'q1',
      type: 'short_answer',
      concepts: ['cpp-class-templates', 'cpp-iterators'],
      file: 'ring.hpp',
      prompt: 'A `RingBuffer<int, 3>` receives pushes of 1, 2, 3, 4 and 5 in that order, then one pop of the oldest element, then a push of 7. Reading it with a range-for loop, which numbers appear? Write them separated by single spaces.',
      answerKey: { accept: ['4 5 7'], match: 'exact' },
      hints: ['Capacity 3 keeps only the three newest of 1 to 5 before the pop.'],
      difficulty: 2,
      verify: {
        checks: [
          { ...probe('    RingBuffer<int, 3> r;\n    for (int v = 1; v <= 5; ++v) r.push(v);\n    r.pop_front();\n    r.push(7);\n    for (int v : r) std::cout << v << " ";\n    std::cout << "\\n";'), output: '4 5 7' },
        ],
      },
    },
    {
      key: 'q2',
      type: 'click_line',
      concepts: ['cpp-class-templates', 'cpp-iterators'],
      file: 'main.cpp',
      prompt: 'Pushing 10, 20 and 30 into an empty buffer of capacity 5 and asking for the newest element gives 0 instead of 30. Click the line that causes it.',
      answerKey: { file: 'ring.hpp', range: [67, 67] },
      hints: ['With three elements, which array slot is the newest, and which slot is the next one to be written?'],
      difficulty: 3,
      verify: {
        fix: { file: 'ring.hpp', line: 67, text: '    const T& back() const { return data_[(head_ + size_ - 1) % N]; }' },
        check: { ...probe('    RingBuffer<int, 5> r;\n    r.push(10);\n    r.push(20);\n    r.push(30);\n    std::cout << r.back() << "\\n";'), output: '30' },
      },
    },
    {
      key: 'q3',
      type: 'mcq',
      concepts: ['cpp-copy', 'cpp-class-templates'],
      file: 'main.cpp',
      prompt: 'In `main`, the line that creates `snapshot` copies a buffer that holds a single `Tracked`. What copy count does the last line print?',
      choices: ['1', '3', '4', '5'],
      answerKey: { correct: 2 },
      hints: ['Pushing a temporary into this buffer takes the `const T&` overload. Then count how many elements a copy of a `std::array` copies.'],
      difficulty: 4,
      verify: {
        checks: [{ output: 'size 4 front 3\nitems: 3 4 5 6\npopped 3 left 3\nsnapshot 1 copies 4 moves 0' }],
        reasoning: 'ring.hpp:45-54 push(const T&) copy-assigns into data_[tail] (1 copy). The implicitly generated copy constructor of RingBuffer copies std::array<Tracked, 3>, which copies all 3 slots, empty or not (3 copies). Total 4; the full program output is checked above.',
      },
    },
    {
      key: 'q4',
      type: 'mcq',
      concepts: ['cpp-iterators', 'cpp-lifetime'],
      file: 'ring.hpp',
      prompt: 'A `RingBuffer<int, 3>` holds 3, 4, 5 (oldest first). A caller takes `auto it = ring.begin();`, then pushes 6, then reads `*it`. What happens?',
      choices: [
        'It reads 3: the iterator still points at the old slot.',
        'It reads 4: the iterator stores a position counted from the oldest element, and the oldest element is now 4.',
        'It reads 6: the iterator points at the newest slot.',
        'The behaviour is undefined, because the push invalidated every iterator and the loop must stop.',
      ],
      answerKey: { correct: 1 },
      hints: ['Look at what `const_iterator` stores and what `at_logical` does with it.'],
      difficulty: 4,
      verify: {
        checks: [
          { ...probe('    RingBuffer<int, 3> r;\n    r.push(3);\n    r.push(4);\n    r.push(5);\n    auto it = r.begin();\n    r.push(6);\n    std::cout << *it << "\\n";'), output: '4' },
        ],
      },
    },
    {
      key: 'q5',
      type: 'ordered_trace',
      concepts: ['cpp-class-templates', 'cpp-iterators'],
      file: 'main.cpp',
      prompt: 'List the functions that start while the program fills and reads the buffer of ints, in the order each first starts: the entry point and the RingBuffer functions that insert, return the oldest element, start the loop, finish the loop and remove the oldest element.',
      answerKey: { steps: [{ file: 'main.cpp', name: 'main' }, { file: 'ring.hpp', name: 'push' }, { file: 'ring.hpp', name: 'front' }, { file: 'ring.hpp', name: 'begin' }, { file: 'ring.hpp', name: 'end' }, { file: 'ring.hpp', name: 'pop_front' }] },
      hints: [],
      difficulty: 3,
      verify: {
        trace: {
          probes: [
            { file: 'main.cpp', from: '#include <iostream>', to: '#include <cstdio>\n#include <iostream>' },
            tp('main.cpp', 'int main() {'),
            { file: 'ring.hpp', from: '#include <array>', to: '#include <array>\n#include <cstdio>' },
            tp('ring.hpp', 'bool push(const T& value) {'),
            tp('ring.hpp', 'std::optional<T> pop_front() {'),
            { file: 'ring.hpp', from: '    const T& front() const { return data_[head_]; }', to: '    const T& front() const {\n        puts("\\n@@trace front");\n        return data_[head_];\n    }' },
            { file: 'ring.hpp', from: '    const_iterator begin() const { return const_iterator(this, 0); }', to: '    const_iterator begin() const {\n        puts("\\n@@trace begin");\n        return const_iterator(this, 0);\n    }' },
            { file: 'ring.hpp', from: '    const_iterator end() const { return const_iterator(this, size_); }', to: '    const_iterator end() const {\n        puts("\\n@@trace end");\n        return const_iterator(this, size_);\n    }' },
          ],
        },
      },
    },
  ],
};
