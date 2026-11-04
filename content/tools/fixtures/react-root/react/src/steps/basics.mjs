// Test fixture: lesson steps for the two fixture concepts.
const L = (...l) => l.join('\n');
const shout = L('export default function App() {', "  return <p>{'hi'.toUpperCase()}</p>;", '}');
export default {
  'react-fx-render': [
    { kind: 'guess', prompt: 'What does this show?', code: shout, choices: ['hi', 'HI'], correct: 1, reveal: 'Curly braces run JavaScript.', verify: { checks: [{ files: { 'App.jsx': shout }, text: 'HI' }] } },
    { kind: 'explain', title: 'Components', text: 'A component returns JSX.', code: shout, verify: { text: 'HI' } },
    { kind: 'watch', text: 'Render it.' },
    { kind: 'gotcha', text: 'Lower-case tags are HTML elements.' },
    { kind: 'recap', points: ['Components are functions.', 'JSX describes the screen.'] },
  ],
  'react-fx-state': [
    { kind: 'guess', prompt: 'Does setting state render again?', choices: ['Yes', 'No'], correct: 0, reveal: 'Setting state schedules a render.', verify: { reasoning: 'react.dev: State: a component’s memory.' } },
    { kind: 'explain', title: 'Two lists', text: 'Child components render too.', code: L("import Row from './Row';", 'export default function App() {', '  return <Row label="x" />;', '}'), verify: { files: { 'Row.jsx': 'export default function Row({ label }) { return <b>{label}</b>; }' }, text: 'x' } },
    { kind: 'watch', text: 'Click the button.' },
    { kind: 'gotcha', text: 'A missing key makes React warn.', code: L('export default function App() {', '  return <ul>{[1, 2].map((n) => <li>{n}</li>)}</ul>;', '}'), verify: { warns: '"key" prop', text: '12' } },
    { kind: 'recap', points: ['State is per component.', 'Effects run after commit.'] },
  ],
};
