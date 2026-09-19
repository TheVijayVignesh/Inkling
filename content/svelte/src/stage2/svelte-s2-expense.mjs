
const q = (key, type, concepts, prompt, file, difficulty, answerKey, verify, extra = {}) => ({ key, type, concepts, prompt, file, difficulty, answerKey, hints: [], verify, ...extra });
export default { id: 'svelte-s2-expense', stage: 2, sizeTier: 'file',
  briefing: {
    "about": "A form for one expense claim. The parent passes in an `entry` (a description, an amount and a category) and an `onsave` callback. The component copies the entry into its own `draft` state, binds the description and amount inputs to it, and derives the tax, the total and whether the form is valid. The category select is not bound: it updates the draft through its own change handler. Save expense sends a copy of the draft to the parent and shows a status message.",
    "files": [
      {
        "path": "src/ExpenseEditor.svelte",
        "role": "The whole form: props, draft state, derived tax, total and validity, markup and styles."
      }
    ],
    "lessons": [
      "svelte-props",
      "svelte-state",
      "svelte-state-proxies",
      "svelte-derived",
      "svelte-bindings",
      "svelte-events",
      "svelte-control"
    ],
    "lookFor": [
      "Read each `$derived` line as a formula. Check that its arithmetic matches what the label on screen promises.",
      "`draft` starts as a copy of the `entry` prop. Decide what changes when you type, and whether the parent's object changes too.",
      "Two ways of keeping an input in step with state are used here: `bind:value`, and a value with a change handler. Compare them.",
      "Validation decides whether Save can be pressed. List every condition it checks."
    ]
  }, questions: [
 q('q1','mcq',['svelte-props','svelte-derived'],'The parent provides an expense of 125.00. Before saving, which amount is shown as the total at the 8% tax rate?','src/ExpenseEditor.svelte',2,{correct:0},{checks:[{entry:'src/ExpenseEditor.svelte',props:{entry:{label:'Train to client',amount:125,category:'travel'}},texts:['Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 10.00 Total: 115.00 Save expense']} ]},{choices:["115.00","10.00","125.00","135.00"]}),
 q('q2','short_answer',['svelte-props','svelte-bindings','svelte-state','svelte-derived'],'A learner replaces the amount with 50. What tax value is displayed?','src/ExpenseEditor.svelte',3,{accept:['4.00'],'match':'number'},{checks:[{entry:'src/ExpenseEditor.svelte',props:{entry:{label:'Taxi',amount:100,category:'travel'}},actions:[{input:'[aria-label="Amount"]',value:'50'}],texts:['Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 8.00 Total: 92.00 Save expense','Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 4.00 Total: 46.00 Save expense']}]}),
 q('q3','multi_select',['svelte-state','svelte-events','svelte-control'],'A user clears the description, then enters a negative amount. Which statements describe the validation and button?','src/ExpenseEditor.svelte',3,{correct:[0,3]},{checks:[{entry:'src/ExpenseEditor.svelte',props:{entry:{label:'Taxi',amount:50,category:'travel'}},actions:[{input:'[aria-label="Description"]',value:''},{input:'[aria-label="Amount"]',value:'-2'}],texts:['Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 4.00 Total: 46.00 Save expense','Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 4.00 Total: 46.00 Enter a description and non-negative amount. Save expense','Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: -0.16 Total: -1.84 Enter a description and non-negative amount. Save expense'],html:'<section aria-label="Expense" class="svelte-1tbb6r0"><h1 class="svelte-1tbb6r0">Expense report</h1><p class="svelte-1tbb6r0">Enter one reimbursable item for review.</p><label class="svelte-1tbb6r0">Description <input aria-label="Description" class="svelte-1tbb6r0"></label><label class="svelte-1tbb6r0">Amount <input aria-label="Amount" type="number" min="0" step="0.01" class="svelte-1tbb6r0"></label><label class="svelte-1tbb6r0">Category <select aria-label="Category" class="svelte-1tbb6r0"><option class="svelte-1tbb6r0" value="travel">Travel</option><option class="svelte-1tbb6r0" value="meals">Meals</option><option class="svelte-1tbb6r0" value="supplies">Supplies</option></select></label><p class="svelte-1tbb6r0">Tax: -0.16</p><p class="svelte-1tbb6r0">Total: -1.84</p><p role="alert" class="svelte-1tbb6r0">Enter a description and non-negative amount.</p><button type="button" class="svelte-1tbb6r0" disabled="">Save expense</button></section>'}],reasoning:'valid derives from both the trimmed label and a finite non-negative amount. The save button is disabled when either condition fails; the total and tax continue to reflect the entered amount.'},{choices:["A negative amount also makes the expense invalid.","A negative amount is clamped to zero before tax is calculated.","The category selection repairs an invalid amount.","Save is disabled when the label is blank."]}),
 q('q4','click_line',['svelte-state','svelte-derived'],'In ExpenseEditor.svelte, reviewers report that the displayed total is lower than the entered amount even though tax should be added. Click the line that calculates the total.','src/ExpenseEditor.svelte',4,{file:'src/ExpenseEditor.svelte',range:[7,7]},{fix:{line:7,text:'  let total = $derived(draft.amount + tax);'},check:{entry:'src/ExpenseEditor.svelte',props:{entry:{label:'Cab fare',amount:100,category:'travel'}},texts:['Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 8.00 Total: 108.00 Save expense']}}),
  q('q5','short_answer',['svelte-state','svelte-events'],'The parent passes the entry `{ label: "Cab fare", amount: 100, category: "travel" }`. After Save expense is clicked, what status message appears?','src/ExpenseEditor.svelte',5,{accept:['Saved Cab fare for review.'],'match':'text'},{checks:[{entry:'src/ExpenseEditor.svelte',props:{entry:{label:'Cab fare',amount:100,category:'travel'}},actions:[{click:'button'}],texts:['Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 8.00 Total: 92.00 Save expense','Expense report Enter one reimbursable item for review. Description Amount Category TravelMealsSupplies Tax: 8.00 Total: 92.00 Save expense Saved Cab fare for review.']}]} )
]};
