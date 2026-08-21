import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import ts from 'typescript';

const id = 'js-s3-workshop';
const conceptId = 'js-bug-patterns';
const entry = 'src/index.js';
const files = {
  'src/config.js': `export const settings = {
  loanDays: 7,
  studentLoanDays: 14,
  currencyScale: 100,
};

export function loanDaysFor(member) {
  return member.kind === "student" ? settings.studentLoanDays : settings.loanDays;
}

export function currencyScale() {
  return settings.currencyScale;
}
`,
  'src/errors.js': `export class MissingMemberError extends Error {
  constructor(id) {
    super("Unknown member: " + id);
    this.name = "MissingMemberError";
  }
}

export class UnavailableBookError extends Error {
  constructor(id) {
    super("Book unavailable: " + id);
    this.name = "UnavailableBookError";
  }
}

export function isDomainError(error) {
  return error instanceof MissingMemberError || error instanceof UnavailableBookError;
}
`,
  'src/clock.js': `export function createClock(initial) {
  let current = new Date(initial);

  function now() {
    return new Date(current.getTime());
  }

  function set(value) {
    current = new Date(value);
  }

  return { now, set };
}

export function isoNow(clock) {
  return clock.now().toISOString();
}
`,
  'src/policy/dates.js': `export function addUtcDays(instant, days) {
  const result = new Date(instant.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function dueDate(clock, days) {
  return addUtcDays(clock.now(), days).toISOString().slice(0, 10);
}

export function isLate(due, returned) {
  return returned.getTime() > new Date(due + "T23:59:59.999Z").getTime();
}
`,
  'src/policy/fees.js': `export function lateFeeCents(daysLate, centsPerDay = 25) {
  return Math.max(0, daysLate) * centsPerDay;
}

export function dollars(cents) {
  return (cents / 100).toFixed(2);
}

export function feeLabel(cents) {
  return "$" + dollars(cents);
}
`,
  'src/repositories/members.js': `const members = new Map([
  ["m1", { id: "m1", name: "Jo", kind: "standard" }],
  ["m2", { id: "m2", name: "Kai", kind: "student" }],
]);

export function getMember(id) {
  return members.get(id);
}

export function allMembers() {
  return [...members.values()].map((member) => ({ ...member }));
}

export function hasMember(id) {
  return members.has(id);
}
`,
  'src/repositories/books.js': `const books = new Map([
  ["b1", { id: "b1", title: "North Window", available: true }],
  ["b2", { id: "b2", title: "Small Rivers", available: false }],
  ["b3", { id: "b3", title: "Signal Garden", available: true }],
]);

export function getBook(id) {
  return books.get(id);
}

export function markUnavailable(id) {
  const book = books.get(id);
  if (!book) return undefined;
  book.available = false;
  return book;
}

export function markAvailable(id) {
  const book = books.get(id);
  if (!book) return undefined;
  book.available = true;
  return book;
}

export function bookList() {
  return [...books.values()].map((book) => ({ ...book }));
}
`,
  'src/repositories/loans.js': `const loans = new Map();
let nextId = 1;

export function createLoan(data) {
  const loan = { id: "L" + nextId++, returnedAt: null, ...data };
  loans.set(loan.id, loan);
  return loan;
}

export function getLoan(id) {
  return loans.get(id);
}

export function openForMember(memberId) {
  return [...loans.values()].filter((loan) => loan.memberId === memberId && !loan.returnedAt);
}

export function markReturned(id, at) {
  const loan = loans.get(id);
  if (!loan) return undefined;
  loan.returnedAt = at;
  return loan;
}

export function allLoans() {
  return [...loans.values()];
}
`,
  'src/cache.js': `export function createMemberCache() {
  const values = new Map();

  function get(memberId) {
    return values.get(memberId);
  }

  function set(memberId, summary) {
    values.set(memberId, summary);
  }

  function invalidate(memberId) {
    values.delete(memberId);
  }

  function size() {
    return values.size;
  }

  return { get, set, invalidate, size };
}

export function remember(cache, memberId, summary) {
  cache.set(memberId, summary);
  return cache.get(memberId);
}
`,
  'src/format/receipt.js': `export function checkoutReceipt(loan, book) {
  return "Loan " + loan.id + " for " + book.title + " is due " + loan.dueOn;
}

export function returnReceipt(loan) {
  return "Returned " + loan.id + " at " + loan.returnedAt;
}

export function memberLabel(member) {
  return member.name + " (" + member.kind + ")";
}
`,
  'src/format/report.js': `export function memberReport(member, loans) {
  return member.name + ":" + loans.length;
}

export function formatLoans(loans) {
  return loans.map((loan) => loan.id + "/" + loan.bookId).join(",");
}

export function formatFee(cents) {
  return "$" + (cents / 100).toFixed(2);
}
`,
  'src/services/members.js': `import { getMember } from "../repositories/members.js";
import { openForMember } from "../repositories/loans.js";
import { memberReport } from "../format/report.js";

export function readMemberReport(memberId, cache) {
  const cached = cache.get(memberId);
  if (cached) return cached;
  const member = getMember(memberId);
  if (!member) return undefined;
  const report = memberReport(member, openForMember(memberId));
  cache.set(memberId, report);
  return report;
}

export function memberName(memberId) {
  return getMember(memberId)?.name;
}
`,
  'src/services/checkout.js': `import { getMember } from "../repositories/members.js";
import { getBook, markUnavailable } from "../repositories/books.js";
import { createLoan } from "../repositories/loans.js";
import { loanDaysFor } from "../config.js";
import { dueDate } from "../policy/dates.js";
import { checkoutReceipt } from "../format/receipt.js";
import { MissingMemberError, UnavailableBookError } from "../errors.js";
import { readMemberReport } from "./members.js";

export function checkout(input, context) {
  const member = getMember(input.memberId);
  if (!member) throw new MissingMemberError(input.memberId);
  const book = getBook(input.bookId);
  if (!book || !book.available) throw new UnavailableBookError(input.bookId);
  const loan = createLoan({ memberId: member.id, bookId: book.id, dueOn: dueDate(context.clock, loanDaysFor(member)) });
  markUnavailable(book.id);
  context.cache.invalidate(member.id);
  const receipt = checkoutReceipt(loan, book);
  const report = readMemberReport(member.id, context.cache);
  return { receipt, report, loan };
}
`,
  'src/services/returns.js': `import { markReturned, getLoan } from "../repositories/loans.js";
import { markAvailable } from "../repositories/books.js";
import { returnReceipt } from "../format/receipt.js";

export function returnBook(loanId, context) {
  const existing = getLoan(loanId);
  if (!existing || existing.returnedAt) return undefined;
  const loan = markReturned(loanId, context.clock.now().toISOString());
  markAvailable(loan.bookId);
  context.cache.invalidate(loan.memberId);
  return { loan, receipt: returnReceipt(loan) };
}

export function canReturn(loanId) {
  const loan = getLoan(loanId);
  return !!loan && !loan.returnedAt;
}
`,
  'src/services/reports.js': `import { getMember } from "../repositories/members.js";
import { openForMember, allLoans } from "../repositories/loans.js";
import { readMemberReport } from "./members.js";
import { formatLoans } from "../format/report.js";

export function reportForMember(id, cache) {
  const member = getMember(id);
  if (!member) return undefined;
  return { label: readMemberReport(id, cache), loans: formatLoans(openForMember(id)) };
}

export function reportAllLoans() {
  return allLoans();
}
`,
  'src/routes/checkout.js': `import { checkout } from "../services/checkout.js";

export function routeCheckout(input, context) {
  return checkout(input, context);
}

export function routeCheckoutSafely(input, context) {
  try {
    return { ok: true, value: checkout(input, context) };
  } catch (error) {
    return { ok: false, error: error.name };
  }
}
`,
  'src/routes/report.js': `import { reportForMember } from "../services/reports.js";

export function routeMemberReport(id, context) {
  return reportForMember(id, context.cache);
}

export function routeLoanCount(id, context) {
  return reportForMember(id, context.cache)?.label;
}
`,
  'src/context.js': `import { createClock } from "./clock.js";
import { createMemberCache } from "./cache.js";

export function createContext(instant = "2024-02-15T12:00:00Z") {
  return { clock: createClock(instant), cache: createMemberCache() };
}

export function contextClock(context) {
  return context.clock.now();
}
`,
  'src/index.js': `import { createContext } from "./context.js";
import { routeCheckout } from "./routes/checkout.js";
import { routeMemberReport } from "./routes/report.js";

export function main() {
  const context = createContext();
  const result = routeCheckout({ memberId: "m2", bookId: "b3" }, context);
  const report = routeMemberReport("m2", context);
  console.log(result.receipt);
  console.log(report.label);
  return { receipt: result.receipt, report: report.label };
}

export function checkoutAnother(input) {
  return routeCheckout(input, createContext());
}
`,
};

const summaryRubric = [
  { id: 'entry', point: '`main` creates a context, routes a checkout, then requests the member report and prints both results.', weight: 2 },
  { id: 'service', point: '`checkout` validates the member and book, creates a loan with a policy-derived due date, marks the book unavailable, and returns a receipt/report.', weight: 3 },
  { id: 'data', point: 'Repository modules hold members, books, and loans; services coordinate those repositories instead of routes mutating them directly.', weight: 2 },
  { id: 'cache', point: 'The member report is cached, and checkout/return invalidate that member’s cached summary after loan state changes.', weight: 3 },
];
const rubrics = {
  summary: summaryRubric,
  flow: [
    { id: 'route', point: '`routeCheckout` passes the request and shared context to the checkout service.', weight: 2 },
    { id: 'member', point: '`checkout` retrieves the member and derives the allowed duration from the member kind.', weight: 2 },
    { id: 'date', point: '`dueDate` advances the fixed clock instant by the duration using UTC calendar days and returns the ISO date.', weight: 3 },
    { id: 'state', point: '`createLoan` stores the loan with a new sequential ID; checkout marks the book unavailable and invalidates the member cache.', weight: 3 },
  ],
};
const questions = [
  { type: 'predict_output', prompt: 'What two lines are printed by this driver?', driver: `import { main } from "./src/index.js";\nmain();`, answerKey: null },
  { type: 'ordered_trace', prompt: 'Trace the checkout request from the entry point through due-date calculation and receipt formatting.', answerKey: { steps: [
    { file: 'src/index.js', name: 'main' }, { file: 'src/routes/checkout.js', name: 'routeCheckout' },
    { file: 'src/services/checkout.js', name: 'checkout' }, { file: 'src/config.js', name: 'loanDaysFor' },
    { file: 'src/policy/dates.js', name: 'dueDate' }, { file: 'src/format/receipt.js', name: 'checkoutReceipt' },
  ] } },
  { type: 'click_function', prompt: 'Click the function that coordinates repositories, date policy, cache invalidation, and the receipt for a checkout.', answerKey: { file: 'src/services/checkout.js', name: 'checkout' } },
  { type: 'click_line', prompt: 'Click the line that invalidates the member summary after a new loan is created.', answerKey: { file: 'src/services/checkout.js', range: [16, 16] } },
  { type: 'mcq', prompt: 'What due date is assigned to member m2 for this checkout?', choices: ['2024-02-29', '2024-02-22', '2024-03-07', '2024-02-15'], correct: 0 },
  { type: 'multi_select', prompt: 'Which state changes occur during a successful checkout?', choices: ['A loan is added to the loan repository.', 'The selected book becomes unavailable.', 'The cached member summary is invalidated.', 'The member record is removed from its repository.'], correct: [0, 1, 2] },
  { type: 'short_answer', prompt: 'What loan ID is created by the first successful checkout?', answerKey: { accept: ['L1'], match: 'exact' } },
  { type: 'ordered_trace', prompt: 'Trace the new loan’s due date from the member category to the final receipt.', answerKey: { steps: [
    { file: 'src/services/checkout.js', name: 'checkout' }, { file: 'src/config.js', name: 'loanDaysFor' },
    { file: 'src/policy/dates.js', name: 'dueDate' }, { file: 'src/clock.js', name: 'now' },
    { file: 'src/policy/dates.js', name: 'addUtcDays' }, { file: 'src/format/receipt.js', name: 'checkoutReceipt' },
  ] } },
  { type: 'free_text', task: 'codebase-summary', prompt: 'Describe the layers in this lending workflow and what happens when `main()` checks out the selected book. Explain why the report read after checkout reflects the new loan.', answerKey: null, rubric: rubrics.summary },
  { type: 'free_text', task: 'data-flow', prompt: 'Trace member m2 and book b3 from the route through the service to the printed receipt. Explain how the due date is calculated and why the following report includes the new loan.', answerKey: null, rubric: rubrics.flow, graderContext: [
    { file: 'src/routes/checkout.js', name: 'routeCheckout' }, { file: 'src/services/checkout.js', name: 'checkout' },
    { file: 'src/config.js', name: 'loanDaysFor' }, { file: 'src/policy/dates.js', name: 'dueDate' },
    { file: 'src/policy/dates.js', name: 'addUtcDays' }, { file: 'src/repositories/loans.js', name: 'createLoan' },
    { file: 'src/cache.js', name: 'createMemberCache' }, { file: 'src/services/members.js', name: 'readMemberReport' },
    { file: 'src/format/receipt.js', name: 'checkoutReceipt' },
  ] },
  { type: 'click_line', prompt: 'A standard member should receive the ordinary loan period. Click the expression that selects the period based on the member kind.', answerKey: { file: 'src/config.js', range: [8, 8] } },
  { type: 'mcq', prompt: 'Why is the member report recomputed after checkout?', choices: ['The checkout invalidates the cached value before requesting the report.', 'The report repository never uses a cache.', 'The route creates a new cache for each read.', 'The book record is used as the cache key.'], correct: 0 },
];

const root = new URL(`../js/repos/${id}/`, import.meta.url);
rmSync(root, { recursive: true, force: true });
const symbols = [];
for (const [file, source] of Object.entries(files)) {
  const target = new URL(`files/${file}`, root);
  mkdirSync(dirname(target.pathname), { recursive: true });
  writeFileSync(target, source);
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const line = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const collect = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name) symbols.push({ file, name: node.name.text, kind: 'function', range: [line(node.getStart(sf)), line(node.end)] });
    if (ts.isClassDeclaration(node) && node.name) {
      symbols.push({ file, name: node.name.text, kind: 'class', range: [line(node.getStart(sf)), line(node.end)] });
      for (const member of node.members) if (ts.isMethodDeclaration(member) && ts.isIdentifier(member.name)) symbols.push({ file, name: member.name.text, kind: 'method', parent: node.name.text, range: [line(member.getStart(sf)), line(member.end)] });
    }
    if (ts.isReturnStatement(node) && node.expression && ts.isObjectLiteralExpression(node.expression))
      for (const member of node.expression.properties)
        if (ts.isMethodDeclaration(member) && ts.isIdentifier(member.name)) symbols.push({ file, name: member.name.text, kind: 'method', range: [line(member.getStart(sf)), line(member.end)] });
    ts.forEachChild(node, collect);
  };
  collect(sf);
}
writeFileSync(new URL('repo.json', root), `${JSON.stringify({ id, language: 'js', sizeTier: 'medium', symbols, summaryRubric }, null, 2)}\n`);

const packPath = new URL('../js/pack.json', import.meta.url);
const pack = JSON.parse((await import('node:fs')).readFileSync(packPath, 'utf8'));
pack.questions = pack.questions.filter((question) => question.stage !== 3 || question.codeRef?.repoId !== id);
pack.repoIds = pack.repoIds.filter((repoId) => repoId !== id);
pack.repoIds.push(id);
questions.forEach((item, index) => {
  const qid = `${id}-q${String(index + 1).padStart(2, '0')}`;
  const prompt = item.driver ? `${item.prompt}\n\n\`\`\`js\n${item.driver}\n\`\`\`` : item.prompt;
  const answerKey = Object.hasOwn(item, 'answerKey') ? item.answerKey : Object.hasOwn(item, 'correct') ? { correct: item.correct } : undefined;
  pack.questions.push({
    id: qid, conceptIds: [conceptId], stage: 3, type: item.type, prompt,
    codeRef: { repoId: id, file: entry }, answerKey,
    ...(item.type === 'mcq' || item.type === 'multi_select' ? { choices: item.choices } : {}),
    ...(item.type === 'free_text' ? { task: item.task, rubric: item.rubric, graderContext: item.graderContext ?? Object.keys(files).map((file) => ({ file })) } : {}),
    hints: ['Follow the values and calls through the layers.', 'Check how state changes before the report or receipt is built.'],
    difficulty: index < 3 ? 3 : index < 8 ? 4 : 5,
  });
});
writeFileSync(packPath, `${JSON.stringify(pack, null, 2)}\n`);
