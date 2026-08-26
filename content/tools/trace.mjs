// Records a JavaScript lesson run step by step for "Watch it run" (M10): before each statement, the line about to
// run, the variables visible there (innermost scope first) and how many output lines exist. The code is instrumented
// with the TypeScript parser (a probe call before every statement), then run like jsrun.mjs's runSnippet: an async
// function body with the app's console formatting. Values are formatted when recorded, so later mutation never
// changes an earlier step; objects get an identity tag (#1, #2…) so shared references are visible.
//
//   recordTrace(code) → { steps: [{ line, vars: [[name, text]], out }], output: string[], truncated? }
// Line 0 is the final step: the run has finished (top-level variables at the end).
import ts from 'typescript';
import { formatValue } from '../../src/lib/runner/inspect.js';
import { harness, normalizeOutput } from './jsrun.mjs';

const MAX_STEPS = 300;
const MAX_VARS = 8;
const MAX_TEXT = 90;
const PROBE = '__inkStep';
const UNSET = '__inkUnset';

const isFn = (n) => ts.isFunctionLike(n) && !ts.isMethodSignature(n);

/** Names a binding pattern declares. */
function bindingNames(name, out = []) {
  if (ts.isIdentifier(name)) out.push(name.text);
  else for (const el of name.elements) if (!ts.isOmittedExpression(el)) bindingNames(el.name, out);
  return out;
}

/** let/const/class declared directly in a statement list (function declarations are left out: hoisted constants). */
function blockNames(statements) {
  const names = [];
  for (const s of statements) {
    if (ts.isVariableStatement(s) && s.declarationList.flags & ts.NodeFlags.BlockScoped)
      for (const d of s.declarationList.declarations) bindingNames(d.name, names);
    if (ts.isClassDeclaration(s) && s.name) names.push(s.name.text);
  }
  return names;
}

/** var declarations anywhere in a function body (not in nested functions). */
function varNames(body) {
  const names = [];
  const visit = (n) => {
    if (isFn(n)) return;
    if (ts.isVariableDeclarationList(n) && !(n.flags & ts.NodeFlags.BlockScoped)) for (const d of n.declarations) bindingNames(d.name, names);
    ts.forEachChild(n, visit);
  };
  ts.forEachChild(body, visit);
  return names;
}

/** Variables visible at a node, innermost scope first. */
function visibleAt(node) {
  const names = [];
  for (let n = node.parent, child = node; n; child = n, n = n.parent) {
    if (ts.isBlock(n) || ts.isSourceFile(n) || ts.isCaseClause(n) || ts.isDefaultClause(n)) names.push(...blockNames(n.statements));
    if (ts.isSourceFile(n)) names.push(...varNames(n));
    if ((ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n)) && n.initializer && ts.isVariableDeclarationList(n.initializer) && child !== n.initializer)
      for (const d of n.initializer.declarations) bindingNames(d.name, names);
    if (ts.isCatchClause(n) && n.variableDeclaration) bindingNames(n.variableDeclaration.name, names);
    if (isFn(n)) {
      for (const p of n.parameters) bindingNames(p.name, names);
      if (n.body && ts.isBlock(n.body)) names.push(...varNames(n.body));
    }
  }
  return [...new Set(names)].filter((x) => !x.startsWith('__ink')).slice(0, MAX_VARS);
}

function probe(sf, node, line) {
  const names = visibleAt(node);
  const caps = names.map((x) => `try{v.push([${JSON.stringify(x)},${x}])}catch{v.push([${JSON.stringify(x)},${UNSET}])}`).join(';');
  return `${PROBE}(${line},()=>{const v=[];${caps};return v});`;
}

/** Inserts a probe before each statement; single-statement bodies are wrapped in a block. */
export function instrument(code) {
  const sf = ts.createSourceFile('lesson.js', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const edits = []; // [pos, text]
  const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const skip = (s) => ts.isFunctionDeclaration(s) || ts.isEmptyStatement(s);
  const inList = (s) => {
    if (!skip(s)) edits.push([s.getStart(sf), probe(sf, s, lineOf(s))]);
  };
  const wrap = (s) => {
    if (!s || ts.isBlock(s) || skip(s)) return;
    edits.push([s.getStart(sf), '{' + probe(sf, s, lineOf(s))], [s.end, '}']);
  };
  const visit = (n) => {
    if (ts.isSourceFile(n) || ts.isBlock(n) || ts.isCaseClause(n) || ts.isDefaultClause(n)) n.statements.forEach(inList);
    if (ts.isIfStatement(n)) (wrap(n.thenStatement), wrap(n.elseStatement));
    if (ts.isIterationStatement(n, false)) wrap(n.statement);
    if (ts.isLabeledStatement(n) && !ts.isBlock(n.statement)) {
      /* a labelled statement keeps its body as is: probing it would detach the label */
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  // The final step: after the last top-level statement, with the top-level variables.
  const end = sf.statements.at(-1);
  const top = end ? probe(sf, end, 0) : `${PROBE}(0,()=>[]);`;
  edits.push([code.length, '\n' + top]);
  let out = code;
  for (const [pos, text] of edits.sort((a, b) => b[0] - a[0])) out = out.slice(0, pos) + text + out.slice(pos);
  return out;
}

/** Runs instrumented code and returns the recorded steps and the printed output. */
export async function recordTrace(code) {
  const instrumented = instrument(code);
  const h = harness();
  const ids = new WeakMap();
  let nextId = 1;
  const unset = Symbol('unset');
  const text = (v) => {
    if (v === unset) return '(not set yet)';
    const s = formatValue(v, 0, new Set(), false);
    const tagged = v !== null && (typeof v === 'object' || typeof v === 'function') ? `#${ids.get(v) ?? (ids.set(v, nextId), nextId++)} ${s}` : s;
    return tagged.length > MAX_TEXT ? tagged.slice(0, MAX_TEXT - 1) + '…' : tagged;
  };
  const steps = [];
  let truncated = false;
  // Formatting a value can run the learner's getters, which contain probes of their own: those are not steps.
  let recording = false;
  const step = (line, capture) => {
    if (recording) return;
    if (steps.length >= MAX_STEPS) return void (truncated = true);
    recording = true;
    try {
      steps.push({ line, vars: capture().map(([k, v]) => [k, text(v)]), out: h.lines.length });
    } finally {
      recording = false;
    }
  };
  process.on('unhandledRejection', h.onRejection);
  try {
    const AsyncFunction = (async () => {}).constructor;
    const fn = new AsyncFunction('console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', PROBE, UNSET, instrumented);
    try {
      await fn(h.console, h.api.setTimeout, h.api.clearTimeout, h.api.setInterval, h.api.clearInterval, step, unset);
    } catch (e) {
      h.uncaught(e, 'Uncaught ');
    }
    await h.idle();
  } finally {
    process.off('unhandledRejection', h.onRejection);
    h.finish();
  }
  // Async code can finish after the top-level end probe: the final step always comes last.
  const endAt = steps.findIndex((s) => s.line === 0);
  if (endAt >= 0 && endAt < steps.length - 1) steps.push({ ...steps.splice(endAt, 1)[0], out: h.lines.length });
  else if (endAt >= 0) steps[endAt].out = h.lines.length;
  const output = normalizeOutput(h.lines.join('\n'));
  return { steps, output: output ? output.split('\n') : [], ...(truncated ? { truncated: true } : {}) };
}
