const f = (s) => `\`\`\`js\n${s}\n\`\`\``;
const driver = (s, output) => ({ driver: s, output });
export default {
  id: 'js-s2-orchard', stage: 2, sizeTier: 'file',
  briefing: {
    "about": "The pricing and stock rules behind a small shop's checkout. A module-level `Map` called `catalog` holds three products by SKU, each with a price, a stock count and a list of tags. `createCart` returns a cart object: its `add` method looks a product up and adds a line, or raises the quantity of a line that is already there, and its `snapshot` method hands out the lines. Separate functions take an array of lines and work out a subtotal, apply a percentage discount, check lines against stock, group SKUs by tag and summarise the cart. `setPrice` and `itemInfo` change and read the catalogue itself.",
    "files": [
      {
        "path": "src/index.js",
        "role": "The catalogue, the cart factory, and the pricing, stock and tag helpers."
      }
    ],
    "lessons": [
      "js-values-copy",
      "js-immutability",
      "js-collections",
      "js-arrays",
      "js-closures",
      "js-destructuring",
      "js-functions",
      "js-conditionals",
      "js-modules"
    ],
    "lookFor": [
      "For every place that copies an object or an array (`{ ...x }`, `[...x]`, `map`), write down which of its fields hold objects or arrays, and who else can reach them.",
      "Find every function that assigns to a property of an object it did not create, and say whose object it is.",
      "`createCart` keeps `lines` inside a closure. List what `add` and `snapshot` hand back to the caller, and whether each is the stored value or a copy.",
      "For each stock or quantity comparison, decide what it returns at the exact boundary value.",
      "`find(fn)` returns the first item for which `fn` is true, or `undefined`; `cond ? a : b` gives `a` when `cond` is truthy, else `b`. Read `add` and `itemInfo` with those in mind."
    ]
  }, questions: [
    { key: 'q1', type: 'predict_output', concepts: ['js-arrays','js-collections','js-immutability'], file: 'src/index.js', prompt: 'Trace the cart through a duplicate add, then apply the discount. What do the three logged values show?\n\n' + f(`import { createCart, subtotal, applyDiscount } from './src/index.js';\nconst c = createCart(); c.add('tea', 2); c.add('tea');\nconst before = c.snapshot(); const after = applyDiscount(before, 10);\nconsole.log(subtotal(before)); console.log(subtotal(after)); console.log(c.snapshot()[0].quantity);`), answerKey: null, hints: ['Which objects do `before` and `after` share, and when is each `subtotal` call evaluated?'], difficulty: 2, verify: { output: '1215\n1215\n3' } },
    { key: 'q2', type: 'short_answer', concepts: ['js-arrays','js-immutability'], file: 'src/index.js', prompt: 'A cart has one tea line with quantity 3. A caller changes the quantity on a returned snapshot to 99, then asks for another snapshot. What quantity does the new snapshot contain?', answerKey: { accept: ['3'], match:'number' }, hints: [], difficulty: 2, verify: { checks: [driver(`import { createCart } from './src/index.js';\nconst c=createCart(); c.add('tea',3); const a=c.snapshot(); a[0].quantity=99; console.log(c.snapshot()[0].quantity);`, '3')] } },
    { key: 'q3', type: 'multi_select', concepts: ['js-arrays','js-collections','js-immutability'], file: 'src/index.js', prompt: 'For a cart with four teas, which statements are true? Select all that apply.', choices: ['The `drink` tag group contains the tea SKU once.', 'Applying a discount changes the input line’s nested item price.', 'A line whose quantity equals stock appears in `stockWarnings`.', 'The tag array on a cart line is independent of the catalog tag array.'], answerKey: { correct: [0,1] }, hints: ['Use the returned group, the input and output prices, and a boundary quantity equal to stock.'], difficulty: 3, verify: { checks: [driver(`import { createCart, groupByTag, stockWarnings, applyDiscount, itemInfo } from './src/index.js';\nconst c=createCart(); c.add('tea',4); const lines=c.snapshot(); console.log(groupByTag(lines).get('drink').join(',')); const before=lines[0].item.price; const d=applyDiscount(lines,10); console.log(before, lines[0].item.price, d[0].item.price); console.log(stockWarnings(lines).length); lines[0].item.tags.push('probe'); console.log(itemInfo('tea').tags.includes('probe')); lines[0].item.tags.pop();`, 'tea\n450 405 405\n0\ntrue')] } },
    { key: 'q4', type: 'click_line', concepts: ['js-collections','js-immutability'], file: 'src/index.js', prompt: 'A promotion preview applies a percentage discount to the lines of the customer’s cart, and the price in the active cart changes before checkout, although the preview is meant to be disposable. In index.js, inside the function that applies the discount, click the line that lets the shared state leak.', answerKey: { file: 'src/index.js', range: [30, 31] }, hints: ['Compare how the cart line and its nested item are copied.'], difficulty: 4, verify: { fix: { line: 30, text: '  const discounted = lines.map((line) => ({ ...line, item: { ...line.item } }));' }, check: { driver: `import { createCart, applyDiscount } from './src/index.js';\nconst c=createCart(); c.add('tea'); applyDiscount(c.snapshot(),10); console.log(c.snapshot()[0].item.price);`, output: '450' } } },
    { key: 'q5', type: 'free_text', concepts: ['js-arrays','js-collections','js-immutability'], file: 'src/index.js', prompt: 'Explain how a line moves from catalog lookup to a total, and identify which copy boundaries protect the catalog and which nested data can still be shared.', task: 'explain-file', rubric: [ { id:'catalog', point:'Describes lookup through the Map and the copied item stored on a new line.', weight:2 }, { id:'merge', point:'Explains duplicate SKUs increment the existing line quantity.', weight:2 }, { id:'total', point:'Explains subtotal uses reduce over price times quantity.', weight:2 }, { id:'copy', point:'Distinguishes the shallow snapshot copy from the nested item and tags references shared with the cart/catalog.', weight:3 } ], hints: [], difficulty: 5, verify: { evidence: { catalog:'src/index.js:2-21 — Map lookup and line creation happen here.', merge:'src/index.js:14-17 — existing quantities are incremented.', total:'src/index.js:25-27 — total is accumulated from line price and quantity.', copy:'src/index.js:19-21, 30-32 — snapshot copies only the line; discount also copies only the line, leaving the nested item shared.' } } },
  ]
};
