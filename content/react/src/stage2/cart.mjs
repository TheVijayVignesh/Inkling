import { freeText, q } from '../stagelib.mjs';

const UNDO = 'button:nth-last-child(2)';
const SHOP = 'Tea shopGreen tea $12.50 Add Green teaEnamel mug $18.00 Add Enamel mugKettle $34.00 Add KettlePaper filters $6.50 Add Paper filters';
const TEA2 = `${SHOP}Cart (2)Green tea$12.50 each−× 2+$25.00RemoveSubtotal$25.00Shipping$4.99Total$29.99UndoClear cart`;
const inc = { click: '[aria-label="Increase Green tea"]' };
const mark = (file) => `console.log('@@trace ${file}'); `;

export default {
  id: 'react-s2-cart',
  stage: 2,
  sizeTier: 'file',
  mount: { entry: 'src/main.jsx', text: TEA2 },
  briefing: {
    about:
      'A small tea shop with a cart and an Undo button. The shop lists four products; Add puts one in the cart, or raises its quantity when it is already there. Each cart line has minus, plus and Remove. Below the lines the page shows the item count, a subtotal, shipping (free from 50.00) and the total. Every change is meant to be undoable. All cart changes go through one reducer, which keeps the lines and a history of earlier line lists.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app.' },
      { path: 'src/Cart.jsx', role: 'The shop, the cart, the summary and the Undo and Clear buttons.' },
      { path: 'src/cartReducer.js', role: 'The reducer: the lines, the history and each action.' },
      { path: 'src/CartLine.jsx', role: 'One cart line with its quantity buttons.' },
      { path: 'src/pricing.js', role: 'Money formatting, line totals, the shipping rule and the summary.' },
      { path: 'src/products.js', role: 'The catalogue; prices are in cents.' },
    ],
    lessons: ['react-state-objects', 'react-reducers', 'react-state-structure', 'react-lists', 'react-events'],
    lookFor: [
      'Which values are stored in the reducer state and which are worked out in `Cart` on every render.',
      'For each action, decide whether it builds new objects and arrays or changes existing ones. Note what `commit` keeps in the history.',
      'Follow one Undo: which array does it put back, and has anything touched the objects inside it since?',
      'Read `shippingFor` and `itemCount` and work out what they return for an empty cart and for exactly 50.00.',
    ],
  },
  questions: [
    q('q1', 'mcq', ['react-state-structure', 'react-lists', 'react-events'],
      'The cart is as it opens, and the learner presses the Add button of the Enamel mug twice. What do the cart heading, the shipping line and the total show?',
      'src/Cart.jsx', 2, { correct: 0 },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [{ click: 'li:nth-child(2) button' }, { click: 'li:nth-child(2) button' }],
            texts: [
              TEA2,
              `${SHOP}Cart (3)Green tea$12.50 each−× 2+$25.00RemoveEnamel mug$18.00 each−× 1+$18.00RemoveSubtotal$43.00Shipping$4.99Total$47.99UndoClear cart`,
              `${SHOP}Cart (4)Green tea$12.50 each−× 2+$25.00RemoveEnamel mug$18.00 each−× 2+$36.00RemoveSubtotal$61.00ShippingFreeTotal$61.00UndoClear cart`,
            ],
          },
        ],
      },
      {
        choices: [
          'Cart (4), shipping Free, total $61.00.',
          'Cart (2), shipping Free, total $61.00.',
          'Cart (4), shipping $4.99, total $65.99.',
          'Cart (3), shipping Free, total $61.00.',
        ],
      }),
    q('q2', 'short_answer', ['react-reducers', 'react-state-snapshot', 'react-state-structure'],
      'From the opening cart the learner adds a Kettle, removes the Green tea line and then presses Undo once. What total does the page show? Give it with the dollar sign.',
      'src/cartReducer.js', 3, { accept: ['$59.00', '59.00'], match: 'text' },
      {
        checks: [
          {
            entry: 'src/main.jsx',
            actions: [{ click: 'li:nth-child(3) button' }, { click: '[aria-label="Remove Green tea"]' }, { click: UNDO }],
            text: `${SHOP}Cart (3)Green tea$12.50 each−× 2+$25.00RemoveKettle$34.00 each−× 1+$34.00RemoveSubtotal$59.00ShippingFreeTotal$59.00UndoClear cart`,
          },
        ],
      }),
    q('q3', 'click_line', ['react-state-objects', 'react-reducers', 'react-purity-strict'],
      'The learner raises the quantity of Green tea twice and presses Undo. The quantity does not go back down. Click the line in the reducer file that lets the history change after it was saved.',
      'src/Cart.jsx', 4, { file: 'src/cartReducer.js', range: [19, 19] },
      {
        fix: { file: 'src/cartReducer.js', line: 19, text: '      line = { ...line, qty: line.qty + delta };' },
        check: {
          entry: 'src/main.jsx',
          actions: [inc, inc, { click: UNDO }],
          text: `${SHOP}Cart (3)Green tea$12.50 each−× 3+$37.50RemoveSubtotal$37.50Shipping$4.99Total$42.49UndoClear cart`,
        },
      }),
    q('q4', 'ordered_trace', ['react-events', 'react-reducers', 'react-state-structure'],
      'The learner presses the Add button of the Enamel mug. Put the files in the order in which their code first runs because of that click: where the click is handled, where the new state is computed, where the totals are worked out and where a cart line is drawn.',
      'src/Cart.jsx', 3,
      { steps: [{ file: 'src/Cart.jsx' }, { file: 'src/cartReducer.js' }, { file: 'src/pricing.js' }, { file: 'src/CartLine.jsx' }] },
      {
        trace: {
          entry: 'src/main.jsx',
          actions: [{ click: 'li:nth-child(2) button' }],
          probes: [
            { file: 'src/Cart.jsx', from: "onClick={() => dispatch({ type: 'add', product })}", to: `onClick={() => { ${mark('src/Cart.jsx')}dispatch({ type: 'add', product }); }}` },
            { file: 'src/cartReducer.js', from: 'export function cartReducer(state, action) {', to: `export function cartReducer(state, action) {\n  ${mark('src/cartReducer.js')}` },
            { file: 'src/pricing.js', from: 'export function summarize(lines) {', to: `export function summarize(lines) {\n  ${mark('src/pricing.js')}` },
            { file: 'src/CartLine.jsx', from: 'export default function CartLine({ line, dispatch }) {', to: `export default function CartLine({ line, dispatch }) {\n  ${mark('src/CartLine.jsx')}` },
          ],
        },
      }),
    freeText('q5', 'explain-file', ['react-state-objects', 'react-reducers', 'react-purity-strict'],
      'Explain how the history is built and why Undo puts back the old quantity after a Remove but not after a plus or minus press. Say what the map in changeQty returns and what it shares with the array it came from.',
      'src/cartReducer.js', 5,
      [
        { id: 'history', point: 'Explains that commit pushes the previous lines array onto the history, and Undo restores the last saved array as the new lines.', weight: 2 },
        { id: 'shared', point: 'Explains that map builds a new array but returns the same line objects, so the old array and the new one share them.', weight: 3 },
        { id: 'mutation', point: 'Identifies the in-place change of line.qty, which also changes the object inside the saved history array.', weight: 3 },
        { id: 'contrast', point: 'Contrasts with Remove, Add of a new product and Clear, which build new arrays or new objects and leave saved arrays untouched.', weight: 2 },
        { id: 'fix', point: 'Says the quantity change must return a new line object (a spread copy with the new qty).', weight: 1 },
      ],
      {
        history: 'src/cartReducer.js:11-13 — commit keeps state.lines in history; :41-44 — undo returns the last history entry as lines.',
        shared: 'src/cartReducer.js:16-22 — map returns line itself for every row, so both arrays hold the same objects.',
        mutation: 'src/cartReducer.js:19 — line.qty += delta changes the object in place, so the saved array sees the new quantity.',
        contrast: 'src/cartReducer.js:28-31 and 37-38 — add spreads a new line, remove filters; neither changes an existing object.',
        fix: 'src/cartReducer.js:19 — replacing it with a copy such as { ...line, qty: line.qty + delta } leaves the saved objects alone.',
      }),
  ],
};
