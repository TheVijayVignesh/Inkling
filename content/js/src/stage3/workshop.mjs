const fence=(s)=>`\`\`\`js\n${s}\n\`\`\``; const D=(driver,output)=>({driver,output});
const rub=[{id:'entry',point:'Explains the entry module creates a context and routes checkout before requesting a report.',weight:2},{id:'validation',point:'Explains member and book checks fail before a loan or availability mutation.',weight:3},{id:'policy',point:'Explains member type selects the loan duration and UTC date policy derives due date.',weight:2},{id:'state',point:'Explains repositories store loan/book state, and identifies that return invalidates cached summaries while checkout currently leaves a stale cached report.',weight:3}];
export default {id:'js-s3-workshop',stage:3,sizeTier:'medium',
  briefing: {
    "about": "A small library lending service, split into layers the way larger apps are. Routes (`routes/`) take a request and call a service. Services (`services/`) hold the steps of each task: borrowing a book, returning it, building a member's report. Repositories (`repositories/`) keep the members, books and loans in module-level `Map`s. Policy files work out due dates and late fees, `format/` turns records into text, and `errors.js` defines error classes for a missing member and an unavailable book. Each run also gets a context from `context.js`: a clock and a cache of member reports. `main` in `index.js` checks out one book and prints the receipt and the member's report.",
    "files": [
      {
        "path": "src/cache.js",
        "role": "`createMemberCache`: a `Map` of member reports with get, set and invalidate."
      },
      {
        "path": "src/clock.js",
        "role": "`createClock`: a settable current time that hands out copies of its `Date`."
      },
      {
        "path": "src/config.js",
        "role": "Loan lengths for standard and student members, and the currency scale."
      },
      {
        "path": "src/context.js",
        "role": "`createContext`: one clock and one member cache for a run."
      },
      {
        "path": "src/errors.js",
        "role": "Error classes for a missing member and an unavailable book."
      },
      {
        "path": "src/format/receipt.js",
        "role": "Text for checkout and return receipts, and a member label."
      },
      {
        "path": "src/format/report.js",
        "role": "Text for a member's report, a list of loans and a fee."
      },
      {
        "path": "src/index.js",
        "role": "Entry point: `main` checks out a book, reads the member's report and prints both."
      },
      {
        "path": "src/policy/dates.js",
        "role": "Adds UTC days to a date, works out a due date and checks lateness."
      },
      {
        "path": "src/policy/fees.js",
        "role": "Late fees in cents and their dollar labels."
      },
      {
        "path": "src/repositories/books.js",
        "role": "The books in a `Map`: look-ups and marking a book available or not."
      },
      {
        "path": "src/repositories/loans.js",
        "role": "The loans in a `Map` with generated ids: create, look up, list open, mark returned."
      },
      {
        "path": "src/repositories/members.js",
        "role": "The two members in a `Map`, with look-ups."
      },
      {
        "path": "src/routes/checkout.js",
        "role": "Checkout routes: one passes errors on, one turns them into a result."
      },
      {
        "path": "src/routes/report.js",
        "role": "Report routes that call the reports service with the context's cache."
      },
      {
        "path": "src/services/checkout.js",
        "role": "`checkout`: the steps of borrowing a book, from the checks to the receipt."
      },
      {
        "path": "src/services/members.js",
        "role": "Reads a member's report, using the cache when it holds one."
      },
      {
        "path": "src/services/reports.js",
        "role": "Builds a member's report object: a label and the open loans."
      },
      {
        "path": "src/services/returns.js",
        "role": "`returnBook`: the steps of returning a loan, and its receipt."
      }
    ],
    "lessons": [
      "js-modules",
      "js-collections",
      "js-dates",
      "js-immutability",
      "js-values-copy",
      "js-errors",
      "js-closures",
      "js-prototypes",
      "js-conditionals",
      "js-operators",
      "js-destructuring",
      "js-bug-patterns"
    ],
    "lookFor": [
      "Follow one request from `index.js` through route, service, repositories and formatting. Note which layer each step lives in.",
      "Repositories keep records in module-level `Map`s; `[...map.values()]` spreads a Map's values into an array. For each repository function, say whether it returns a stored object, a new object or a new array.",
      "List the cache calls made by `checkout`, `returnBook` and `readMemberReport`, and the loan or book changes made in the same functions.",
      "In `checkout`, note which lines read, check, write or throw, and which of them come before and which after each state change.",
      "Dates pass through the clock, the policy and the formatting. Note where a `Date` is copied and where only a date string is kept."
    ]
  },summaryRubric:rub,questions:[
{key:'q1',type:'ordered_trace',concepts:['js-modules','js-dates','js-collections'],file:'src/index.js',prompt:'The entry point has already created its context. Start at the route it calls to borrow a book, and end at the receipt text. Counting rule: list every function this repo defines that runs on the path, once each, in the order it starts running. A factory such as `createX` and the lookups it calls count; built-ins do not.',answerKey:{steps:[{file:'src/routes/checkout.js',name:'routeCheckout'},{file:'src/services/checkout.js',name:'checkout'},{file:'src/repositories/members.js',name:'getMember'},{file:'src/repositories/books.js',name:'getBook'},{file:'src/config.js',name:'loanDaysFor'},{file:'src/policy/dates.js',name:'dueDate'},{file:'src/clock.js',name:'now'},{file:'src/policy/dates.js',name:'addUtcDays'},{file:'src/repositories/loans.js',name:'createLoan'},{file:'src/repositories/books.js',name:'markUnavailable'},{file:'src/format/receipt.js',name:'checkoutReceipt'}]},hints:['Keep the checks and state writes in the order they occur.'],difficulty:4,verify:{driver:`import { main } from './src/index.js'; main();`}},
{key:'q2',type:'click_line',concepts:['js-collections'],file:'src/index.js',prompt:'After a patron borrows a copy, their report still shows the old loan count because a cached summary was reused. In the service that creates the loan, click the line where the report is read right after the loan is written, before the cache has been cleared.',answerKey:{file:'src/services/checkout.js',range:[18,18]},hints:['Compare cache reads and writes around the repository mutation.'],difficulty:4,verify:{fix:{line:18,text:'  context.cache.invalidate(member.id);\n  const report = readMemberReport(member.id, context.cache);'},check:{driver:`import { createContext } from './src/context.js'; import { routeCheckout } from './src/routes/checkout.js'; import { readMemberReport } from './src/services/members.js';\nconst c=createContext(); readMemberReport('m2',c.cache); const r=routeCheckout({memberId:'m2',bookId:'b1'},c); console.log(r.report, readMemberReport('m2',c.cache));`,output:'Kai:1 Kai:1'} }},
{key:'q3',type:'predict_output',concepts:['js-modules','js-dates','js-collections','js-immutability'],file:'src/index.js',prompt:'In a fresh run of this code (no loan has been created before), check out the student member’s available book with a fixed context date, then print its receipt and the open loan count. What appears?\n\n'+fence(`import { routeCheckout } from './src/routes/checkout.js'; import { createContext } from './src/context.js'; import { openForMember } from './src/repositories/loans.js';\nconst c=createContext('2024-02-15T12:00:00Z'); const r=routeCheckout({memberId:'m2',bookId:'b1'},c); console.log(r.receipt); console.log(openForMember('m2').length);`),answerKey:null,hints:['Trace the member record and fixed context through the date policy, then inspect the returned receipt.'],difficulty:4,verify:{output:'Loan L1 for North Window is due 2024-02-29\n1'}},
{key:'q4',type:'multi_select',concepts:['js-immutability','js-collections'],file:'src/index.js',prompt:'Which statements follow when records change and the member summary is reused? Select all that apply.',choices:['The loan repository returns a new array from openForMember.','The return path invalidates the member summary after changing loan state.','A failed request creates a loan before checking book availability.','The books repository stores book records in a Map and changes availability on the stored object.'],answerKey:{correct:[0,1,3]},hints:['Compare the return path with the borrowing path, and check what the repository methods return.'],difficulty:5,verify:{checks:[D(`import { createContext } from './src/context.js'; import { routeCheckout } from './src/routes/checkout.js'; import { readMemberReport } from './src/services/members.js'; import { openForMember } from './src/repositories/loans.js'; import { getBook } from './src/repositories/books.js'; import { allLoans } from './src/repositories/loans.js'; import { returnBook } from './src/services/returns.js';\nconst c=createContext(); const result=routeCheckout({memberId:'m1',bookId:'b3'},c); console.log(getBook('b3').available, result.loan.bookId); const rows=openForMember('m1'); const before=result.report; returnBook(rows[0].id,c); console.log(Array.isArray(rows), rows!==openForMember('m1')); console.log(before, readMemberReport('m1',c.cache)); const count=allLoans().length; try { routeCheckout({memberId:'m1',bookId:'b2'},c); } catch(e) { console.log(e.name); } console.log(allLoans().length===count);`, 'false b3\ntrue true\nJo:1 Jo:0\nUnavailableBookError\ntrue')]}},
{key:'q5',type:'short_answer',concepts:['js-dates','js-immutability'],file:'src/index.js',prompt:'With a fresh context at 2024-02-15T12:00:00Z, check out available book `b3` to standard member `m1` through `routeCheckout`. Print the created loan’s `dueOn` and whether `context.clock.now().toISOString()` still equals the initial instant. What exact two values appear? Write them separated by one space.',answerKey:{accept:['2024-02-22 true'],match:'exact'},hints:[],difficulty:5,verify:{checks:[D(`import { createContext } from './src/context.js'; import { routeCheckout } from './src/routes/checkout.js'; const c=createContext('2024-02-15T12:00:00Z'); const before=c.clock.now().toISOString(); const result=routeCheckout({memberId:'m1',bookId:'b3'},c); console.log(result.loan.dueOn, c.clock.now().toISOString()===before);`,'2024-02-22 true')]}},
{key:'q6',type:'free_text',concepts:['js-immutability'],file:'src/index.js',prompt:'Explain the borrowing data flow across routes, service, repositories, policy, formatting, and cache. Include where failures stop the flow, which state changes persist, and why a previously cached report can be stale.',task:'data-flow',graderContext:[{file:'src/index.js',name:'main'},{file:'src/routes/checkout.js',name:'routeCheckout'},{file:'src/services/checkout.js',name:'checkout'},{file:'src/repositories/loans.js',name:'createLoan'},{file:'src/policy/dates.js',name:'dueDate'},{file:'src/cache.js',name:'invalidate'}],rubric:rub,hints:[],difficulty:5,verify:{evidence:{entry:'src/index.js:5-12, src/routes/checkout.js:3-5 — main creates context and routes the request.',validation:'src/services/checkout.js:11-15 — member and book are checked before writes.',policy:'src/services/checkout.js:15, src/config.js:7-9, src/policy/dates.js:7-9 — member duration feeds UTC due date calculation.',state:'src/repositories/loans.js:4-8, src/repositories/books.js:11-16, src/services/checkout.js:15-18, src/services/returns.js:5-12 — checkout changes loan and book state but does not invalidate; return invalidates the cached member report.'}}}
]};
