// Steps of the C++ fixture lesson.
export default {
  'cpp-fx-basics': [
    {
      kind: 'guess',
      prompt: 'What does this print?',
      code: '#include <iostream>\nint main() {\n  std::cout << 3 + 4 << \'\\n\';\n  return 0;\n}\n',
      choices: ['7', '34', 'nothing'],
      correct: 0,
      reveal: 'The sum is computed before it is streamed.',
      verify: { reasoning: 'covered by the lesson snippet run' },
    },
    {
      kind: 'explain',
      title: 'cout',
      text: 'The << operator streams a value. This prints `42`.',
      code: '#include <iostream>\nint main() {\n  std::cout << 42 << \'\\n\';\n  return 0;\n}\n',
    },
    { kind: 'watch', text: 'Watch the snippet run once.' },
    {
      kind: 'gotcha',
      text: 'throw is a compile error here because exceptions are off.',
      code: 'int main() {\n  throw 1;\n}\n',
      expectCompileError: { line: 2, contains: 'exceptions' },
    },
    { kind: 'recap', points: ['std::cout prints.', 'No exceptions in the runner.'] },
  ],
};
