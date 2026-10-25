// Steps of the Python fixture lesson py-fx-values.
export default {
  'py-fx-values': [
    {
      kind: 'guess',
      prompt: 'What does this print?',
      code: 'print(3 + 4)\n',
      choices: ['7', '34', 'nothing'],
      correct: 0,
      reveal: 'The numbers are added first, so it prints 7.',
      verify: { reasoning: 'covered by the lesson snippet run' },
    },
    {
      kind: 'explain',
      title: 'print',
      text: 'print shows a value. This prints `42`.',
      code: 'print(42)\n',
    },
    {
      kind: 'explain',
      title: 'input',
      text: 'input reads one line. With 21 typed in the box, this prints `42`.',
      code: 'n = int(input())\nprint(n * 2)\n',
      verify: { stdin: '21\n', output: '42' },
    },
    { kind: 'watch', text: 'Watch the snippet run once.' },
    {
      kind: 'gotcha',
      text: 'Dividing by zero stops the program with a ZeroDivisionError.',
      code: 'print(1 / 0)\n',
      verify: { error: { type: 'ZeroDivisionError', contains: 'zero' } },
    },
    { kind: 'recap', points: ['A name points at a value.', 'print shows it.'] },
  ],
};
