// JavaScript symbols exactly as the app's indexer extracts them (scripts/fixtures/build-fixture-repo.mjs; the planned
// tree-sitter indexer keeps the same shape): top-level functions, classes and their methods, top-level variables
// (functions when initialized with an arrow or function expression), one level inside top-level functions, and the
// methods of an object literal returned by a top-level factory function. Used to write repo.json `symbols` for JS
// repos and to instrument functions when verifying ordered traces.
import ts from 'typescript';

const isFn = (init) => init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init));

/** Symbols of one file: { file, name, kind, range: [start, end], parent? }[] in source order. */
export function jsSymbols(file, text) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const line = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const range = (node) => [line(node.getStart(sf)), line(node.end)];
  const out = [];
  const add = (name, kind, node, parent) => out.push({ file, name, kind, range: range(node), ...(parent && { parent }) });
  function collect(statements, parent) {
    for (const st of statements) {
      if (ts.isFunctionDeclaration(st) && st.name) {
        add(st.name.text, 'function', st, parent);
        if (!parent && st.body) collect(st.body.statements, st.name.text);
      } else if (ts.isClassDeclaration(st) && st.name) {
        add(st.name.text, 'class', st, parent);
        for (const m of st.members) if (ts.isMethodDeclaration(m) && m.name && ts.isIdentifier(m.name)) add(m.name.text, 'method', m, st.name.text);
      } else if (ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) add(d.name.text, isFn(d.initializer) ? 'function' : 'variable', st, parent);
      } else if (parent && ts.isReturnStatement(st) && st.expression && ts.isObjectLiteralExpression(st.expression)) {
        for (const m of st.expression.properties) {
          const fnLike = ts.isMethodDeclaration(m) || (ts.isPropertyAssignment(m) && isFn(m.initializer));
          if (fnLike && m.name && ts.isIdentifier(m.name)) add(m.name.text, 'method', m, parent);
        }
      }
    }
  }
  collect(sf.statements, undefined);
  return out;
}

/**
 * Inserts a trace call at the start of every listed function's body (functions found by symbol start line), so a
 * driver run reports the real call order. Each call prints `\u0001TRACE <file>:<name>` through console.log.
 */
export function instrument(file, text, names) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const wanted = new Map(jsSymbols(file, text).filter((s) => names.includes(s.name)).map((s) => [s.range[0] + ':' + s.name, s]));
  const edits = [];
  const mark = (name) => `console.log("\\u0001TRACE ${file}:${name}");`;
  (function visit(node) {
    let name;
    let fn;
    if ((ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)) && node.name && ts.isIdentifier(node.name)) (name = node.name.text), (fn = node);
    else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && isFn(node.initializer)) (name = node.name.text), (fn = node.initializer);
    else if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && isFn(node.initializer)) (name = node.name.text), (fn = node.initializer);
    if (fn && name) {
      const startLine = sf.getLineAndCharacterOfPosition((ts.isVariableDeclaration(node) ? node.parent.parent : node).getStart(sf)).line + 1;
      if (wanted.has(startLine + ':' + name) && fn.body) {
        if (ts.isBlock(fn.body)) edits.push({ at: fn.body.getStart(sf) + 1, text: mark(name) });
        else {
          edits.push({ at: fn.body.getStart(sf), text: `(${mark(name).slice(0, -1)}, (` });
          edits.push({ at: fn.body.end, text: '))' });
        }
      }
    }
    ts.forEachChild(node, visit);
  })(sf);
  edits.sort((a, b) => b.at - a.at);
  let out = text;
  for (const e of edits) out = out.slice(0, e.at) + e.text + out.slice(e.at);
  return out;
}

/** Splits a run's output into the trace (file:name in call order) and the remaining output. */
export function splitTrace(output) {
  const trace = [];
  const rest = [];
  for (const l of output.split('\n')) {
    const m = /^\u0001TRACE (.+)$/.exec(l);
    if (m) trace.push(m[1]);
    else rest.push(l);
  }
  return { trace, output: rest.join('\n') };
}

/** Whether `steps` (file + optional name) appear in order within the traced calls. */
export function isSubsequence(steps, trace) {
  let i = 0;
  for (const t of trace) {
    const [file, name] = [t.slice(0, t.lastIndexOf(':')), t.slice(t.lastIndexOf(':') + 1)];
    const s = steps[i];
    if (s && s.file === file && (!s.name || s.name === name)) i++;
  }
  return i === steps.length;
}
