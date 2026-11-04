// Test fixture: checks of every Stage 1 type the React track uses, each verified by a render in jsdom.
const L = (...l) => l.join('\n');
const F = (code) => '```jsx\n' + code + '\n```';
const greet = L('export default function App() {', "  const name = 'Ada';", '  return <h1>Hello, {name}</h1>;', '}');
const counter = L(
  "import { useState, useEffect } from 'react';",
  'export default function App() {',
  '  const [n, setN] = useState(0);',
  "  console.log('render', n);",
  "  useEffect(() => { console.log('effect', n); }, [n]);",
  '  return <button onClick={() => setN(n + 1)}>{n}</button>;',
  '}',
);
export default [
  {
    concept: 'react-fx-render',
    lesson: { mentalModel: 'A component is a function that returns JSX.', snippet: greet, gotcha: 'A component name starts with a capital letter.', verify: { text: 'Hello, Ada' } },
    questions: [
      {
        key: 'a',
        type: 'mcq',
        difficulty: 1,
        prompt: 'What does this component show?\n' + F(greet),
        choices: ['Hello, name', 'Hello, Ada', 'Nothing'],
        answerKey: { correct: 1 },
        hints: [],
        verify: { checks: [{ files: { 'App.jsx': greet }, text: 'Hello, Ada' }] },
      },
      {
        key: 'b',
        type: 'fill_blank',
        difficulty: 2,
        prompt: 'Fill the blank so the list renders without a React warning.\n' + F(L("const items = ['a', 'b'];", 'export default function App() {', '  return <ul>{items.map((x) => <li ___={x}>{x}</li>)}</ul>;', '}')),
        answerKey: { blanks: [['key']] },
        hints: [],
        verify: { text: 'ab' },
      },
      {
        key: 'c',
        type: 'spot_error',
        difficulty: 2,
        prompt: 'Which line makes React warn?\n' + F(L("const items = ['a', 'b'];", 'export default function App() {', '  return <ul>{items.map((x) => <li>{x}</li>)}</ul>;', '}')),
        answerKey: { lines: [3] },
        hints: [],
        verify: { fix: { line: 3, text: '  return <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>;' }, intended: { text: 'ab' } },
      },
      {
        key: 'd',
        type: 'short_answer',
        difficulty: 2,
        prompt: 'Which prop does React use to match list items between renders?',
        answerKey: { accept: ['key'], match: 'text' },
        hints: [],
        verify: { checks: [{ files: { 'App.jsx': L('export default function App() {', '  return <ul>{[1, 2].map((n) => <li>{n}</li>)}</ul>;', '}') }, warns: '"key" prop' }] },
      },
    ],
  },
  {
    concept: 'react-fx-state',
    lesson: { mentalModel: 'State lives in React; setting it renders again.', snippet: counter, gotcha: 'Effects run after the render they belong to.' },
    questions: [
      { key: 'a', type: 'predict_output', difficulty: 1, prompt: 'What does this component log when it first appears?\n' + F(counter), hints: [], verify: { output: 'render 0\neffect 0' } },
      {
        key: 'b',
        type: 'mcq',
        difficulty: 2,
        prompt: 'The button is clicked once. What does it show?',
        choices: ['0', '1', '2'],
        answerKey: { correct: 1 },
        hints: [],
        verify: { checks: [{ files: { 'App.jsx': counter }, actions: [{ click: 'button' }], texts: ['0', '1'], output: 'render 0\neffect 0\nrender 1\neffect 1' }] },
      },
      {
        key: 'c',
        type: 'multi_select',
        difficulty: 2,
        prompt: 'Which hooks does the lesson snippet call?',
        choices: ['useState', 'useEffect', 'useRef', 'useMemo'],
        answerKey: { correct: [0, 1] },
        hints: [],
        verify: { reasoning: 'Read from the snippet: it imports and calls useState and useEffect only.' },
      },
      {
        key: 'd',
        type: 'predict_output',
        difficulty: 3,
        prompt: 'What does this log?\n' + F(L("import { useLayoutEffect, useEffect } from 'react';", 'export default function App() {', "  useEffect(() => console.log('effect'));", "  useLayoutEffect(() => console.log('layout'));", "  console.log('render');", '  return null;', '}')),
        hints: [],
        verify: { output: 'render\nlayout\neffect' },
      },
    ],
  },
];
