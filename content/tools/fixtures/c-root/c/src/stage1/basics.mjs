// Test fixture for content/tools/build-c.test.ts: one tiny C lesson (not content; never published).
export default [
  {
    concept: 'c-fx-basics',
    lesson: {
      mentalModel: 'A C program starts in main; printf writes text. This one prints `7`.',
      snippet: '#include <stdio.h>\nint main(void) {\n  printf("%d\\n", 3 + 4);\n  return 0;\n}\n',
      gotcha: 'Forget the newline and the output has no line end.',
      verify: { output: '7' },
    },
    questions: [
      {
        key: 'a',
        type: 'predict_output',
        difficulty: 1,
        prompt: 'What does this program print?\n```c\n#include <stdio.h>\nint main(void) {\n  int n = 2;\n  printf("%d %d\\n", n, n * 5);\n  return 0;\n}\n```',
        hints: [],
        verify: {},
      },
      {
        key: 'b',
        type: 'mcq',
        difficulty: 1,
        prompt: 'Which function does the program start in?',
        choices: ['start', 'main', 'begin'],
        answerKey: { correct: 1 },
        hints: [],
        verify: { checks: [{ code: '#include <stdio.h>\nint main(void) {\n  puts("main ran");\n  return 0;\n}\n', output: 'main ran' }] },
      },
      {
        key: 'c',
        type: 'short_answer',
        difficulty: 2,
        prompt: 'What number does `3 + 4` produce?',
        answerKey: { accept: ['7'], match: 'number' },
        hints: [],
        verify: { checks: [{ code: '#include <stdio.h>\nint main(void) {\n  printf("%d\\n", 3 + 4);\n  return 0;\n}\n', output: '7' }] },
      },
      {
        key: 'd',
        type: 'fill_blank',
        difficulty: 2,
        prompt: 'Fill the blank so the program prints 7.\n```c\n#include <stdio.h>\nint main(void) {\n  printf("%d\\n", ___);\n  return 0;\n}\n```',
        answerKey: { blanks: [['3 + 4', '7']] },
        hints: [],
        verify: { output: '7' },
      },
      {
        key: 'e',
        type: 'spot_error',
        difficulty: 3,
        prompt: 'The program should print 6, the sum of 1, 2 and 3. Which line is wrong?\n```c\n#include <stdio.h>\nint main(void) {\n  int total = 0;\n  for (int i = 1; i < 3; i++) total += i;\n  printf("%d\\n", total);\n  return 0;\n}\n```',
        answerKey: { lines: [4] },
        hints: [],
        verify: { fix: { line: 4, text: '  for (int i = 1; i < 4; i++) total += i;' }, intended: '6' },
      },
    ],
  },
];
