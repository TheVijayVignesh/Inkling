// Test fixture: a React Stage 2 repo with a mutation bug (push + setState with the same array: no re-render).
export default {
  id: 'react-s2-tally',
  stage: 2,
  sizeTier: 'file',
  mount: { entry: 'src/main.jsx', text: 'Total: 3More' },
  briefing: {
    about: 'A tiny tally: a list of numbers and a button that appends the next number.',
    files: [
      { path: 'src/Tally.jsx', role: 'The component: state and the More button.' },
      { path: 'src/total.js', role: 'Sums the list.' },
      { path: 'src/main.jsx', role: 'Renders the tally into #root.' },
    ],
    lessons: ['react-fx-state'],
    lookFor: ['How the list changes when More is clicked.', 'What React compares to decide to render again.'],
  },
  questions: [
    {
      key: 'q1',
      type: 'click_line',
      concepts: ['react-fx-state'],
      prompt: 'Clicking More never changes the total on screen. Click the line that causes it.',
      file: 'src/main.jsx',
      answerKey: { file: 'src/Tally.jsx', range: [7, 7] },
      hints: [],
      difficulty: 2,
      verify: {
        fix: { line: 7, text: '    setItems([...items, items.length + 1]); return;' },
        check: { files: { '__check__.jsx': "import Tally from './src/Tally';\nexport default () => <Tally start={[1, 2]} />;\n" }, entry: '__check__.jsx', actions: [{ click: 'button' }], texts: ['Total: 3More', 'Total: 6More'] },
      },
    },
    {
      key: 'q2',
      type: 'click_function',
      concepts: ['react-fx-render'],
      prompt: 'Which function sums the numbers?',
      file: 'src/Tally.jsx',
      answerKey: { file: 'src/total.js', name: 'total' },
      hints: [],
      difficulty: 1,
      verify: { reasoning: 'total.js defines total, which reduces the list to its sum.' },
    },
  ],
};
