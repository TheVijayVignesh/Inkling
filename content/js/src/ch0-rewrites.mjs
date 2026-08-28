// Fuller explanations for the Chapter 0 parts (M10 follow-up, user request: "enough to give a complete understanding").
// Keyed by concept, then by the part's title; the code samples stay as they are. Facts follow MDN and javascript.info.
export default {
  'js-run': {
    'Top to bottom':
      'Each line here is a statement: one complete instruction. JavaScript runs them strictly in order. It finishes the first one completely, then starts the second, and so on to the end of the file. Nothing runs early and nothing is skipped (unless you write code that tells it to, which you will learn soon). That is why the output appears in exactly the same order as the `console.log` lines. When you read code, do what the computer does: start at the top and go line by line, keeping track of what has happened so far.',
    'Text versus values':
      'Quotes decide how JavaScript treats what you write. Inside quotes you have a string: text that is kept exactly as typed, character for character, so `\'2 * 21\'` is just the five characters 2, space, *, space, 21. Without quotes, JavaScript treats `2 * 21` as an expression and works out its value, 42, before printing. `console.log` can take several values separated by commas; it prints them on one line with a single space between each, which is handy for labelling output, as in `console.log(\'Answer:\', 42)`.',
    Comments:
      'A comment is a note for people reading the code. Everything from `//` to the end of that line is ignored by JavaScript, so a comment can sit on its own line or after a statement. Use comments to explain why code does something, not what it does: the code already says what. You will also see comments used to switch a line off temporarily while testing, by putting `//` in front of it. For notes over several lines there is a second form: `/*` starts the comment and `*/` ends it.',
    'Values have types':
      'Every value has a type, and the type decides what you can do with it. Numbers (`42`, `3.5`, `-7`) can be added, multiplied and compared. Strings are text in single or double quotes (`\'hello\'`, `"hello"`); they can be joined and searched, but not multiplied. Booleans are the two values `true` and `false`, the answers to yes-or-no questions. Two special values mean "nothing": `undefined` (no value has been given) and `null` (deliberately empty). `typeof value` tells you the type as a string.',
  },
  'js-variables': {
    'Naming a value':
      'A declaration creates a variable: `const price = 4;` makes a box called `price` and puts 4 in it. The `=` here means "store", not "is equal to". From then on, wherever you write `price`, JavaScript looks in the box and uses what it finds, so `price * count` is worked out as 4 * 3. Choose names that say what the value means in your program (`price`, `count`, `userName`) rather than what it is (`number1`); good names make code readable without comments.',
    '`let` can change':
      '`let` creates a variable whose value can be replaced later. To change it, write the name, `=`, and the new value, without `let` again: `let` appears only once, where the variable is created. The old value is gone after the assignment; the variable holds one value at a time. Reading the variable always gives its current value, so the same `console.log(mood)` prints different things before and after the change. Use `let` for things that genuinely change: a running total, a counter, the current page.',
    '`const` can\'t':
      '`const` (short for constant) creates a variable that must get its value immediately and can never be reassigned. Trying `price = 5` after `const price = 4` stops the program with a TypeError. That restriction is useful: when you read code and see `const`, you know that name means the same thing everywhere below it. The common style is to use `const` by default and switch to `let` only when the value really has to change. (You may meet `var` in older code: it is an older way to declare variables with looser rules; prefer `let` and `const`.)',
    'Declared once, used many times':
      'A variable is declared once, with `let` or `const`, and then used by name as often as you like. Declaring the same name twice in the same block is a SyntaxError, which protects you from accidentally creating a second variable when you meant to update the first. Using a name that was never declared stops the program with a ReferenceError ("lives is not defined"): almost always a typo, so check the spelling and capital letters. The example updates `lives` twice; each line reads the current value, subtracts one and stores the result.',
  },
  'js-operators': {
    Arithmetic:
      'The arithmetic operators are `+` (add), `-` (subtract), `*` (multiply), `/` (divide), `%` (remainder) and `**` (power). JavaScript has one number type for both whole numbers and decimals, so division never rounds: `7 / 2` is 3.5. The remainder `%` is what is left after dividing as many whole times as possible: 7 % 2 is 1 (7 = 3 × 2 + 1) and 8 % 2 is 0. A remainder of 0 means "divides exactly", which is how programs test for even numbers. `2 ** 3` means 2 × 2 × 2.',
    'Order of operations':
      'When an expression has several operators, JavaScript follows the same precedence rules as school maths: `**` first, then `*`, `/` and `%`, then `+` and `-`; operators with the same precedence go left to right. So `1 + 2 * 3` is 1 + 6 = 7, not 9. Parentheses override the rules: whatever is inside them is worked out first, so `(1 + 2) * 3` is 9. Adding parentheses even when they are not strictly needed is good practice: it makes your intention obvious to the next reader.',
    'Joining text':
      'When `+` has a string on either side, it does not add: it joins (concatenates) the two pieces of text into a new string. It adds nothing in between, so `first + last` gives AdaLovelace; include the space yourself, as in `first + \' \' + last`. If one side is a number and the other a string, the number is turned into text first, so `\'Total: \' + 5` gives "Total: 5" and `\'5\' + 1` gives "51", not 6. Later you will meet template literals (backticks with `${...}`), a neater way to build text.',
    'Shortcuts for updating':
      'Changing a variable based on its own value is so common that there are shortcuts. `x += 5` means `x = x + 5`; likewise `-=`, `*=`, `/=` and `%=`. `x++` adds 1 and `x--` subtracts 1, which you will see in almost every counting loop. In the example: score starts at 10, `+= 5` makes it 15, `*= 2` makes it 30 and `++` makes it 31. These shortcuts only work on variables declared with `let`, since they reassign the variable.',
  },
  'js-booleans': {
    Comparisons:
      'A comparison asks a yes-or-no question about two values and answers with a boolean. The operators are `===` (equal), `!==` (not equal), `<`, `>`, `<=` and `>=`. `===` is strict: it is true only when both values have the same type and the same value, so `5 === \'5\'` is false because one is a number and the other text. Note the difference between `=`, which stores a value in a variable, and `===`, which compares. Mixing them up is one of the most common beginner bugs.',
    'And, or, not':
      'Logical operators combine yes-or-no answers. `a && b` (and) is true only when both sides are true: "sunny and warm" fails if it is not warm. `a || b` (or) is true when at least one side is true. `!a` (not) flips a boolean: `!true` is false. You can combine them, as in `age >= 18 && hasTicket`, and use parentheses to group: `isMember || (age < 12 && withParent)`. Without parentheses `&&` is worked out before `||`, just as `*` comes before `+`.',
    'Truthy and falsy':
      'JavaScript lets any value stand in for a yes or a no, for example as an `if` condition. Six values count as no (falsy): `false`, `0`, `\'\'` (the empty string), `null`, `undefined` and `NaN` ("not a number"). Every other value counts as yes (truthy), including some that look like no: the string `\'0\'`, the string `\'false\'` and an empty array `[]`. This is why `if (name)` reads as "if name is not empty". `Boolean(x)` converts any value to `true` or `false`, so you can check which way a value goes.',
  },
  'js-conditionals': {
    '`if`':
      'An `if` statement has a condition in parentheses and a block in braces: `if (condition) { ... }`. JavaScript works out the condition first. If it is truthy, every statement in the block runs; if it is falsy, the whole block is skipped. Either way, the program then carries on with the first line after the closing brace. That is why "Still running" is printed whatever the battery level. The condition is usually a comparison, but any expression works, following the truthy/falsy rules.',
    '`else` and `else if`':
      'An `else` block gives the code to run when the `if` condition is false, so exactly one of the two blocks runs. `else if (...)` adds another question in between. JavaScript checks the conditions from top to bottom and runs the block of the first one that is true, then skips all the rest, even if later conditions would also be true. That is why the order matters: with `hour = 14`, `hour < 12` fails, `hour < 18` is true, so "Good afternoon" prints and the final `else` is never reached.',
    '`switch`':
      '`switch` compares one value against a list of possible values. JavaScript checks each `case` with `===` and starts running at the first one that matches. It then keeps running into the following cases until it meets `break`, which leaves the switch. Leaving `break` out on purpose lets several cases share code, as `\'sat\'` and `\'sun\'` do here; leaving it out by accident is a classic bug. `default` runs when no case matched. A chain of `if`/`else if` can do the same job; `switch` is just tidier when you compare one value with many fixed options.',
  },
  'js-loops': {
    'The three parts of `for`':
      'A `for` loop header has three parts separated by semicolons. The start (`let i = 1`) runs once, before anything else, and usually creates a counter. The condition (`i <= 5`) is checked before every round: if it is true the body runs, if false the loop ends. The step (`i = i + 2`) runs after each round, then the condition is checked again. Here `i` is 1, 3, 5, then becomes 7, the condition fails and the loop stops. Trace a loop by writing down the counter\'s value at each check.',
    'Visiting each item':
      '`for (const item of list)` runs the body once for every item of an array, in order, with `item` holding the current one. You don\'t manage a counter, so you can\'t get the start or end wrong. The variable is created fresh for each round, which is why it can be a `const`. A very common pattern is the accumulator: a variable declared before the loop (here `total = 0`) that each round updates (`total = total + s`). After the loop it holds the combined result: 4 + 9 + 7 = 20.',
    '`while` and `break`':
      '`while (condition) { ... }` checks its condition before every round and keeps going as long as it is true. Use it when you can\'t know the number of rounds in advance. Something in the body must eventually make the condition false, or the loop runs forever and the program freezes. `while (true)` deliberately never stops on its own; the body must leave with `break`, which ends the loop immediately and continues after it. Here the loop tries 1, 2, 3… and breaks at 8, the first number whose square is over 50.',
  },
  'js-function-basics': {
    'Define, then call':
      'A function declaration (`function hello() { ... }`) only creates the function: it gives a name to the block of code but runs none of it. The code runs when you call the function by writing its name followed by parentheses, `hello()`. Each call runs the whole body from the top, so calling twice prints twice. Forgetting the parentheses (`hello;`) does not call it: it just refers to the function. A function can be called as many times as you like, from anywhere after it is defined.',
    Parameters:
      'Parameters are the names listed in a function\'s parentheses, like `name` and `city`. They act as variables inside the function, and each call fills them with the values you pass, called arguments, matched by position: the first argument goes to the first parameter, the second to the second. So `introduce(\'Ada\', \'London\')` runs the body with `name = \'Ada\'` and `city = \'London\'`, and the next call runs it again with new values. Swapping the arguments swaps the meaning, so their order matters.',
    '`return`':
      '`return value` ends the function and sends `value` back to the place where it was called. The call expression is then replaced by that value, so `const h = half(9)` stores 4.5 in `h`, and `half(9) + 1` would be 5.5. `return` stops the function at once: any code after it in the same function is never run, which is why "never printed" doesn\'t appear. A function that finishes without a `return` (or with a bare `return;`) gives back `undefined`.',
  },
  'js-collection-basics': {
    'Arrays: lists in order':
      'An array is written with square brackets and commas: `[\'Ann\', \'Bo\']`. Each item has a position called its index, and indexes start at 0, so the first item is `queue[0]` and the second `queue[1]`. `queue.length` is the number of items, which makes the last index `length - 1`. `queue.push(\'Cy\')` adds an item at the end and changes the array in place. Arrays can hold any values, even mixed types, but usually hold a list of similar things.',
    'Objects: named values':
      'An object is written with braces and holds properties: pairs of a name (the key) and a value, like `{ title: \'Dune\', pages: 412 }`. Where an array finds items by position, an object finds them by name, which suits describing one thing with several facts. Read a property with a dot, `book.title`. Assigning to a property changes it (`book.pages = 400`), and assigning to a name that doesn\'t exist yet adds it (`book.read = true`). Even when the object is in a `const`, its properties can change: `const` only stops the variable pointing at a different object.',
    'Lists and loops together':
      'Arrays and loops are made for each other: an array holds many values and a `for...of` loop lets you do something with each one. Whatever the length of the list, the same few lines handle it. Typical jobs are printing every item, adding them up (an accumulator), counting the ones that match a condition (an `if` inside the loop), or finding the largest. You will use this pattern constantly, and later learn array methods like `map` and `filter` that package the common versions.',
  },
};
