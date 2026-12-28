// Worker thread behind scripts/indexing/py-index.mjs: Pyodide's own `ast` module indexes the Python files. Receives
// { files, port, sab } messages, answers on `port` with { result } | { error } and then wakes the caller (Atomics.notify on sab).
import { parentPort } from 'node:worker_threads';
import { loadPyodide } from 'pyodide';

const py = await loadPyodide({});
py.runPython(String.raw`
import ast, json, re, posixpath

_LINES = re.compile(r"\r\n|\r|\n")

def _is_nested_scope(node):
    return isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))

def _start(node):
    # a decorated def or class starts at its first decorator, so a click on "@property" is inside the symbol
    d = getattr(node, "decorator_list", None)
    return min([node.lineno] + [x.lineno for x in d]) if d else node.lineno

def _targets(t, out):
    if isinstance(t, ast.Name):
        out.append(t)
    elif isinstance(t, (ast.Tuple, ast.List)):
        for e in t.elts:
            _targets(e, out)
    elif isinstance(t, ast.Starred):
        _targets(t.value, out)

def _bodies(st):
    # statement lists inside a compound statement that is not itself a scope
    if isinstance(st, (ast.If, ast.For, ast.AsyncFor, ast.While)):
        return [st.body, st.orelse]
    if isinstance(st, (ast.With, ast.AsyncWith)):
        return [st.body]
    if isinstance(st, (ast.Try, getattr(ast, "TryStar", ast.Try))):
        return [st.body, *[h.body for h in st.handlers], st.orelse, st.finalbody]
    if isinstance(st, ast.Match):
        return [c.body for c in st.cases]
    return []

def _collect(stmts, parent, scope, syms, dunder_all):
    for st in stmts:
        if isinstance(st, (ast.FunctionDef, ast.AsyncFunctionDef)):
            kind = "method" if scope == "class" else "function"
            syms.append(_sym(st.name, kind, _start(st), st.end_lineno, parent, scope, dunder_all))
            _collect(st.body, st.name, "function", syms, dunder_all)
        elif isinstance(st, ast.ClassDef):
            syms.append(_sym(st.name, "class", _start(st), st.end_lineno, parent, scope, dunder_all))
            _collect(st.body, st.name, "class", syms, dunder_all)
        elif scope != "function" and isinstance(st, (ast.Assign, ast.AnnAssign)):
            ts = []
            for t in (st.targets if isinstance(st, ast.Assign) else [st.target]):
                _targets(t, ts)
            for t in ts:
                if t.id == "__all__" and scope == "module":
                    v = st.value
                    if isinstance(v, (ast.List, ast.Tuple)):
                        dunder_all.update(e.value for e in v.elts if isinstance(e, ast.Constant) and isinstance(e.value, str))
                syms.append(_sym(t.id, "variable", st.lineno, st.end_lineno, parent, scope, dunder_all))
        elif scope == "module" and isinstance(st, ast.AugAssign) and isinstance(st.target, ast.Name) and st.target.id == "__all__":
            if isinstance(st.value, (ast.List, ast.Tuple)):
                dunder_all.update(e.value for e in st.value.elts if isinstance(e, ast.Constant) and isinstance(e.value, str))
        elif scope != "function" and hasattr(ast, "TypeAlias") and isinstance(st, ast.TypeAlias) and isinstance(st.name, ast.Name):
            syms.append(_sym(st.name.id, "typedef", st.lineno, st.end_lineno, parent, scope, dunder_all))
        else:
            for body in _bodies(st):
                _collect(body, parent, scope, syms, dunder_all)

def _sym(name, kind, a, b, parent, scope, dunder_all):
    d = {"name": name, "kind": kind, "range": [a, b], "exported": False, "_scope": scope}
    if parent is not None:
        d["parent"] = parent
    return d

def _finish(syms, dunder_all):
    for s in syms:
        scope = s.pop("_scope")
        s["exported"] = scope != "function" and (not s["name"].startswith("_") or s["name"] in dunder_all)

def _imports(stmts, path, files, out):
    for st in stmts:
        if isinstance(st, ast.Import):
            for a in st.names:
                local = a.asname or a.name.split(".")[0]
                out.append({"source": a.name, "names": [local], "resolvedFile": _resolve(path, 0, a.name, files)})
        elif isinstance(st, ast.ImportFrom):
            source = "." * st.level + (st.module or "")
            names = []
            for a in st.names:
                names.append(a.name)
                if a.asname:
                    names.append(a.asname)
            r = _resolve(path, st.level, st.module, files, [a.name for a in st.names])
            out.append({"source": source, "names": names, "resolvedFile": r})
        elif _is_nested_scope(st):
            continue
        else:
            for body in _bodies(st):
                _imports(body, path, files, out)

def _resolve(path, level, module, files, names=()):
    rel = (module or "").replace(".", "/")
    def hit(base):
        for cand in ([posixpath.join(base, rel) + ".py", posixpath.join(base, rel, "__init__.py")] if rel else [posixpath.join(base, "__init__.py")]):
            cand = posixpath.normpath(cand)
            if cand in files:
                return cand
        return None
    here = posixpath.dirname(path)
    if level:
        base = here
        for _ in range(level - 1):
            base = posixpath.dirname(base)
        r = hit(base)
        if r is None and not rel and len(names) == 1:
            m = posixpath.normpath(posixpath.join(base, names[0] + ".py"))
            r = m if m in files else None
        return r
    # absolute: next to the importer (the script's directory is on sys.path), then each parent up to the repo root
    base = here
    while True:
        r = hit(base)
        if r:
            return r
        if base in ("", "."):
            break
        base = posixpath.dirname(base)
    # a package kept under a source folder (src/pkg/mod.py): a unique path suffix
    tail = [rel + ".py", rel + "/__init__.py"] if rel else []
    found = sorted((f for f in files if any(f.endswith("/" + t) for t in tail)), key=lambda f: (len(f), f))
    return found[0] if found else None

def _col(lines, line, off):
    s = lines[line - 1] if 0 < line <= len(lines) else ""
    return (len(s.encode("utf-8")[:off].decode("utf-8", "ignore")) if not s.isascii() else off) + 1

def _outer_parts(node):
    # parts of a function evaluated in the enclosing scope: decorators, defaults, annotations, return annotation
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
        a = node.args
        parts = list(node.decorator_list) + list(a.defaults) + [d for d in a.kw_defaults if d is not None]
        parts += [x.annotation for x in a.posonlyargs + a.args + a.kwonlyargs if x.annotation is not None]
        parts += [x.annotation for x in (a.vararg, a.kwarg) if x is not None and x.annotation is not None]
        if node.returns is not None:
            parts.append(node.returns)
        return parts
    if isinstance(node, ast.Lambda):
        return list(node.args.defaults) + [d for d in node.args.kw_defaults if d is not None]
    return []

def _function_locals(fn):
    a = fn.args
    names = {x.arg for x in a.posonlyargs + a.args + a.kwonlyargs}
    names.update(x.arg for x in (a.vararg, a.kwarg) if x is not None)
    declared = set()
    body = fn.body if isinstance(fn.body, list) else [fn.body]
    stack = list(body)
    while stack:
        n = stack.pop()
        if isinstance(n, ast.Name) and isinstance(n.ctx, (ast.Store, ast.Del)):
            names.add(n.id)
        elif isinstance(n, (ast.Global, ast.Nonlocal)):
            declared.update(n.names)
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            continue  # its own scope (the name is an indexed symbol: uses of it stay references)
        elif isinstance(n, ast.Lambda):
            continue
        elif isinstance(n, (ast.Import, ast.ImportFrom)):
            names.update((x.asname or x.name.split(".")[0]) for x in n.names)
        elif isinstance(n, ast.ExceptHandler) and n.name:
            names.add(n.name)
        elif isinstance(n, (ast.MatchAs, ast.MatchStar)) and n.name:
            names.add(n.name)
        elif isinstance(n, ast.MatchMapping) and n.rest:
            names.add(n.rest)
        stack.extend(ast.iter_child_nodes(n))
    return frozenset(names - declared)

def index_files(files):
    trees, per = {}, {}
    for path, text in files.items():
        try:
            trees[path] = ast.parse(text, path)
        except (SyntaxError, ValueError):
            trees[path] = None
    for path, tree in trees.items():
        syms, imps, dunder_all = [], [], set()
        if tree is not None:
            _collect(tree.body, None, "module", syms, dunder_all)
            _finish(syms, dunder_all)
            _imports(tree.body, path, files, imps)
        merged = {}
        for i in imps:
            key = i["source"]
            if key in merged:
                for n in i["names"]:
                    if n not in merged[key]["names"]:
                        merged[key]["names"].append(n)
            else:
                merged[key] = i
        for i in merged.values():
            if i["resolvedFile"] is None:
                del i["resolvedFile"]
        per[path] = {"symbols": syms, "imports": list(merged.values()), "refs": []}
    names = set()
    for fs in per.values():
        names.update(s["name"] for s in fs["symbols"])
        for i in fs["imports"]:
            names.update(i["names"])
    for path, tree in trees.items():
        if tree is None:
            continue
        lines = _LINES.split(files[path])
        seen, refs = set(), per[path]["refs"]
        stack = [(tree, frozenset())]
        while stack:
            node, shadow = stack.pop()
            key = None
            if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load) and node.id in names and node.id not in shadow:
                key = (node.id, node.lineno, _col(lines, node.lineno, node.col_offset))
            elif isinstance(node, ast.Attribute) and isinstance(node.ctx, ast.Load) and node.attr in names and node.end_lineno is not None:
                key = (node.attr, node.end_lineno, _col(lines, node.end_lineno, node.end_col_offset - len(node.attr.encode("utf-8"))))
            if key is not None and key not in seen:
                seen.add(key)
                refs.append({"name": key[0], "line": key[1], "col": key[2]})
            inner = shadow
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)):
                # a parameter or local of a function hides a repo symbol of the same name inside it
                inner = shadow | _function_locals(node)
            elif isinstance(node, (ast.ListComp, ast.SetComp, ast.GeneratorExp, ast.DictComp)):
                inner = shadow | frozenset(n.id for g in node.generators for n in ast.walk(g.target) if isinstance(n, ast.Name))
            for child in ast.iter_child_nodes(node):
                stack.append((child, inner if child not in _outer_parts(node) else shadow))
        refs.sort(key=lambda r: (r["line"], r["col"], r["name"]))
    return json.dumps(per)
`);
const indexFiles = py.globals.get('index_files');

parentPort.on('message', ({ files, port, sab }) => {
  let reply;
  try {
    reply = { result: JSON.parse(indexFiles(py.toPy(files))) };
  } catch (e) {
    reply = { error: String(e?.message ?? e).split('\n').slice(-3).join('\n') };
  }
  port.postMessage(reply);
  const flag = new Int32Array(sab);
  Atomics.store(flag, 0, 1);
  Atomics.notify(flag, 0);
});
parentPort.postMessage({ ready: true });
