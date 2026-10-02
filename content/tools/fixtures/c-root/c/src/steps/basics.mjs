// Steps of the C fixture lesson.
export default {
  'c-fx-basics': [
    {
      kind: 'guess',
      prompt: 'What does this print?',
      code: '#include <stdio.h>\nint main(void) {\n  printf("%d\\n", 3 + 4);\n  return 0;\n}\n',
      choices: ['7', '34', 'nothing'],
      correct: 0,
      reveal: 'The expression is added first, so it prints 7.',
      verify: { reasoning: 'covered by the lesson snippet run' },
    },
    {
      kind: 'explain',
      title: 'printf',
      text: 'printf formats values into text. This prints `42`.',
      code: '#include <stdio.h>\nint main(void) {\n  printf("%d\\n", 42);\n  return 0;\n}\n',
    },
    { kind: 'watch', text: 'Watch the snippet run once.' },
    {
      kind: 'gotcha',
      text: 'An undeclared name is a compile error, so nothing runs.',
      code: 'int main(void) { return y; }\n',
      expectCompileError: { line: 1, contains: 'undeclared' },
    },
    { kind: 'recap', points: ['main is where C starts.', 'printf prints formatted text.'] },
  ],
};
