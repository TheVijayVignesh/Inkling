// Test fixture for content/tools/build-c.test.ts: one tiny C++ lesson (not content; never published).
export default [
  {
    concept: 'cpp-fx-basics',
    lesson: {
      mentalModel: 'std::cout writes to standard output. This one prints `7`.',
      snippet: '#include <iostream>\nint main() {\n  std::cout << 3 + 4 << \'\\n\';\n  return 0;\n}\n',
      gotcha: 'Exceptions are switched off in the Inkling runner, so throw is a compile error.',
      verify: { output: '7' },
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        difficulty: 1,
        prompt: 'What does this program print?\n```cpp\n#include <iostream>\nint main() {\n  int n = 3;\n  std::cout << n << " " << n * n << \'\\n\';\n  return 0;\n}\n```',
        hints: [],
        verify: {},
      },
      {
        key: 'b',
        type: 'mcq',
        difficulty: 1,
        prompt: 'Which stream object prints to the terminal?',
        choices: ['std::cout', 'std::cin', 'std::vector'],
        answerKey: { correct: 0 },
        hints: [],
        verify: { checks: [{ code: '#include <iostream>\nint main() {\n  std::cout << "out\\n";\n  return 0;\n}\n', output: 'out' }] },
      },
      {
        key: 'c',
        type: 'short_answer',
        difficulty: 2,
        prompt: 'How many characters does the string "abc" hold?',
        answerKey: { accept: ['3'], match: 'number' },
        hints: [],
        verify: { checks: [{ code: '#include <iostream>\n#include <string>\nint main() {\n  std::cout << std::string("abc").size() << \'\\n\';\n  return 0;\n}\n', output: '3' }] },
      },
      {
        key: 'd',
        type: 'spot_error',
        difficulty: 3,
        prompt: 'The program should print 6. Which line is wrong?\n```cpp\n#include <iostream>\nint main() {\n  int total = 0;\n  for (int i = 1; i < 3; i++) total += i;\n  std::cout << total << \'\\n\';\n  return 0;\n}\n```',
        answerKey: { lines: [4] },
        hints: [],
        verify: { fix: { line: 4, text: '  for (int i = 1; i < 4; i++) total += i;' }, intended: '6' },
      },
    ],
  },
];
