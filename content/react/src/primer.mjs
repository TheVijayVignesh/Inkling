// Primer of the React track: reading before lesson 1. What React is, what JSX is, what a component is, where code runs, how the lessons
// work. Explain pages, then self-checks (never scored), then a recap. Code samples are rendered by build-stage1.mjs on React's
// development build. Facts follow react.dev (Quick Start, Writing Markup with JSX, Your First Component).
import { J, app, clicks } from './lib.mjs';

const explain = (title, text, code, verify) => ({ kind: 'explain', title, text, ...(code ? { code } : {}), ...(verify ? { verify } : {}) });

const greeting = J`
function Greeting({ name }) {
  return <p>Hello, {name}!</p>;
}

export default function App() {
  return <Greeting name="Ada" />;
}
`;
const counter = J`
import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);
  console.log('body runs, count is', count);
  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;
}
`;
const whereRuns = J`
import { useEffect } from 'react';

export default function App() {
  console.log('1 body');
  useEffect(() => { console.log('2 effect'); }, []);
  return <button onClick={() => console.log('3 handler')}>Go</button>;
}
`;

export default {
  id: 'react-primer',
  title: 'What React is',
  blurb: 'Before the first lesson: a page as a function of data, JSX, components and where each piece of code runs. Assumes JavaScript Chapters 0 to 3.',
  minutes: 15,
  steps: [
    explain(
      'A page as a function of data',
      'React is a JavaScript library for building user interfaces. Its one big idea: you write a function that takes data and returns a description of the screen for that data. When the data changes, React calls the function again, compares the new description with the old one, and changes only what differs. You never write "find that element and update it"; you write what the screen should look like for the current data. Everything in this track follows from that one idea.',
    ),
    explain(
      'JSX is JavaScript',
      'The screen description is written in JSX, which looks like HTML inside JavaScript. It is not a string and not a template language: a build step turns `<p>{x}</p>` into the plain function call `jsx("p", { children: x })`, which returns a small object describing a paragraph. Because it is only JavaScript, `{ }` can hold any expression, and JSX can sit in variables, arrays, `if` branches and return values. Lesson 1 teaches the rules; the console here does the same translation as a real project.',
    ),
    explain(
      'A component is a function',
      'A component is a JavaScript function that returns JSX, and its name starts with a capital letter. You use it like a tag: `<Greeting name="Ada" />` calls `Greeting({ name: "Ada" })` and puts what it returns in that place. Components contain other components, so an app is a tree of them with one component at the root. Here `App` is the root and it uses `Greeting` once. The first-letter rule matters: a lower-case tag such as `<greeting>` is treated as an HTML element, not as your function.',
      greeting,
      { text: 'Hello, Ada!' },
    ),
    explain(
      'The body runs on every render',
      'Calling the component function is called rendering. The body runs once when the component first appears and again every time its data changes, from the top, with the new values. `useState` is how a component keeps a value between those calls. In this example the body prints a line each time it runs: once on the first render, and once more after each click, because setting state asks React to render again. Do not treat the body as a place that runs once, like a script.',
      counter,
      { actions: clicks(2), texts: ['Clicked 0', 'Clicked 1', 'Clicked 2'], output: 'body runs, count is 0\nbody runs, count is 1\nbody runs, count is 2' },
    ),
    explain(
      'Where each piece of code runs',
      'There are three places. The body runs during rendering, and it must only work out the JSX. A handler such as `onClick` runs later, when the user acts. An effect, from `useEffect`, runs after React has put the result on the screen. In this example, the body prints 1 on mount and the effect prints 2; the handler prints 3 only when you click, after the page has been shown. Knowing which of the three a line belongs to is the first skill of reading React.',
      whereRuns,
      { actions: clicks(1), output: '1 body\n2 effect\n3 handler' },
    ),
    explain(
      'How lessons here work',
      'Each lesson follows the same parts: a warm-up guess (not scored), explanations, Watch it run, Watch out, a recap, then the checks. Press "Render the snippet" to see a lesson\'s component live in a preview, click and type in it, and read what it prints with `console.log` in the console below. In predict checks you type the lines a component prints; the answer is graded against a real run. Examples use React 19 and run on its development build, so React\'s own warnings appear as they would in a real project.',
    ),
    {
      kind: 'selfcheck',
      prompt: 'A component\'s data changes. What does React do?',
      choices: ['Calls the component function again and updates only what differs', 'Reloads the page', 'Does nothing until a handler calls a render method yourself'],
      correct: 0,
      reveal: 'React calls the function again with the new data, compares the new description with the old one and changes only the differences. You never call a render method yourself.',
      verify: { reasoning: 'react.dev, Render and Commit: React re-renders the component whose state updated, then commits only the differences to the DOM.' },
    },
    {
      kind: 'selfcheck',
      prompt: 'What does this print on first render?',
      code: J`
export default function App() {
  console.log('A');
  return <p>{console.log('B')}</p>;
}
`,
      choices: ['A then B', 'B then A', 'Only A'],
      correct: 0,
      reveal: 'The body runs top to bottom: line 2 prints A, then the JSX is worked out and the expression in braces prints B. (The empty paragraph is what is left.)',
      verify: { checks: [{ files: app("export default function App() {\n  console.log('A');\n  return <p>{console.log('B')}</p>;\n}"), output: 'A\nB' }] },
    },
    {
      kind: 'selfcheck',
      prompt: 'Which of these is a component you could write as <Card />?',
      choices: ['function card() { return <div /> }', 'function Card() { return <div /> }', 'const Card = <div />'],
      correct: 1,
      reveal: 'A component is a function whose name starts with a capital letter. A lower-case name would be read as an HTML tag, and `<div />` alone is an element, not a function.',
      verify: { checks: [{ files: app("function Card() { return <b>x</b>; }\nexport default function App() { return <Card />; }"), text: 'x' }] },
    },
    {
      kind: 'recap',
      points: [
        'A component is a function from data to a description of the screen, written in JSX.',
        'JSX is JavaScript: `{ }` holds an expression, and tags with capitals call your functions.',
        'The body renders on every update; handlers run on events; effects run after the screen is updated.',
        'The next lesson starts with the JSX rules, and from then on every lesson has code you can render.',
      ],
    },
  ],
};
