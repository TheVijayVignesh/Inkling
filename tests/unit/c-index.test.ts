// E4: the symbol index for C and C++ sources (scripts/indexing/c-index.mjs, merged by scripts/indexing/content-index.mjs).
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { indexNativeFiles, isNativeFile, maskSource } from '../../scripts/indexing/c-index.mjs';
import { buildContentIndex } from '../../scripts/indexing/content-index.mjs';
import type { FileSymbols } from '../../src/lib/types';

const idx = (files: Record<string, string>) => indexNativeFiles(files) as Record<string, FileSymbols>;
/** "kind name@a-b" per symbol, with "<parent" when it has one. */
const summary = (fs: FileSymbols) => fs.symbols.map((s) => `${s.kind} ${s.name}@${s.range[0]}${s.range[1] !== s.range[0] ? '-' + s.range[1] : ''}${s.parent ? '<' + s.parent : ''}`);
const names = (fs: FileSymbols, kind: string) => fs.symbols.filter((s) => s.kind === kind).map((s) => s.name);

describe('file kinds', () => {
  it('C and C++ source and header extensions', () => {
    for (const f of ['a.c', 'a.h', 'a.cpp', 'a.cc', 'a.cxx', 'a.hpp', 'a.hh', 'a.ipp', 'dir/A.CPP']) expect(isNativeFile(f), f).toBe(true);
    for (const f of ['a.js', 'a.ts', 'a.svelte', 'a.sql', 'Makefile', 'a.cs']) expect(isNativeFile(f), f).toBe(false);
  });
});

describe('maskSource', () => {
  it('blanks comments and literals but keeps offsets, newlines and quotes', () => {
    const src = 'int a; // x { \n/* } */ char *s = "}{"; char c = \'{\'; int n = 1\'000;\nconst char *r = R"x(} " )x";\n';
    const { code, noComments } = maskSource(src);
    expect(code.length).toBe(src.length);
    expect(code.split('\n').length).toBe(src.split('\n').length);
    expect(code).not.toMatch(/[{}]/);
    expect(code).toContain('int n = 1\'000;');
    expect(noComments).toContain('"}{"');
    expect(noComments).not.toContain('// x');
  });
});

describe('C', () => {
  const files = {
    'list.h': `#ifndef LIST_H
#define LIST_H
#include <stddef.h>
#define MAX(a, b) \\
  ((a) > (b) ? (a) : (b))
#define VERSION 3
typedef struct Node { int value; struct Node *next; } Node;
typedef struct { size_t len; Node *head; } List, *ListPtr;
typedef int (*cmp_fn)(const void *, const void *);
enum Color { RED, GREEN = 2, BLUE };
union U { int i; float f; };
extern int counter;
void list_push(List *l, int v);
static inline int twice(int x) { return x * 2; }
#endif
`,
    'main.c': `#include "list.h"
#include <stdio.h>
// a comment with { brace
static int hidden = 1;
int table[] = {1, 2, 3};
const char *names[] = {"a{", "b"};
int (*handler)(int) = NULL;
struct Config { int a, b; } cfg;
int old_style(a, b) int a; int b; { return a + b; }
void list_push(List *l, int v) {
  Node *n = 0; (void)n; (void)l; (void)v;
  if (MAX(1, 2)) { puts("}"); }
}
int main(void) {
  List l = {0};
  list_push(&l, twice(2));
  return RED;
}
`,
  };
  const r = idx(files);

  it('header: macros (multi-line, include guard skipped), struct/union/enum tags, typedefs, enumerators, static inline', () => {
    expect(summary(r['list.h'])).toEqual([
      'macro MAX@4-5',
      'macro VERSION@6',
      'struct Node@7',
      'variable value@7<Node',
      'variable next@7<Node',
      'typedef List@8',
      'typedef ListPtr@8',
      'variable len@8<List',
      'variable head@8<List',
      'typedef cmp_fn@9',
      'enum Color@10',
      'variable RED@10',
      'variable GREEN@10',
      'variable BLUE@10',
      'struct U@11',
      'variable i@11<U',
      'variable f@11<U',
      'function twice@14',
    ]);
  });

  it('skips prototypes, extern declarations and K&R definitions; keeps globals, function pointers and tagged variables', () => {
    const m = r['main.c'];
    expect(names(m, 'function')).toEqual(['list_push', 'main']);
    expect(m.symbols.map((s) => s.name)).not.toContain('old_style');
    expect(m.symbols.map((s) => s.name)).not.toContain('counter');
    expect(m.symbols.filter((s) => !s.parent && s.kind === 'variable').map((s) => s.name)).toEqual(['hidden', 'table', 'names', 'handler', 'cfg']);
    expect(m.symbols.find((s) => s.name === 'list_push')!.range).toEqual([10, 13]);
    expect(m.symbols.find((s) => s.name === 'main')!.range).toEqual([14, 18]);
  });

  it('exported means not static (functions, variables) or declared in a header (types, macros)', () => {
    const exp = (f: string, n: string) => r[f].symbols.find((s) => s.name === n)!.exported;
    expect(exp('main.c', 'hidden')).toBe(false);
    expect(exp('main.c', 'table')).toBe(true);
    expect(exp('main.c', 'main')).toBe(true);
    expect(exp('main.c', 'Config')).toBe(false);
    expect(exp('list.h', 'Node')).toBe(true);
    expect(exp('list.h', 'MAX')).toBe(true);
    expect(exp('list.h', 'twice')).toBe(false); // static inline
  });

  it('#include "x.h" resolves to a repo file and lists its top-level names; system headers are not imports', () => {
    expect(r['main.c'].imports).toHaveLength(1);
    expect(r['main.c'].imports[0].source).toBe('list.h');
    expect(r['main.c'].imports[0].resolvedFile).toBe('list.h');
    expect(r['main.c'].imports[0].names).toEqual(expect.arrayContaining(['Node', 'List', 'MAX', 'twice', 'RED']));
    expect(r['list.h'].imports).toEqual([]);
  });

  it('includes resolve relative to the including file, then by path suffix', () => {
    const t = idx({ 'src/a.c': '#include "../inc/b.h"\n#include "c.h"\nint a;\n', 'inc/b.h': 'int b(void) { return 1; }\n', 'inc/deep/c.h': '#define C 1\n' });
    expect(t['src/a.c'].imports.map((i) => i.resolvedFile)).toEqual(['inc/b.h', 'inc/deep/c.h']);
  });

  it('references: identifiers naming a repo-defined type, function or macro, never the declaring token or text in strings', () => {
    const refs = r['main.c'].refs.map((x) => `${x.name}@${x.line}`);
    expect(refs).toEqual(expect.arrayContaining(['List@10', 'Node@11', 'MAX@12', 'list_push@16', 'twice@16', 'RED@17']));
    expect(refs).not.toContain('list_push@10'); // the declaration
    expect(refs).not.toContain('main@14');
    expect(r['list.h'].refs.map((x) => `${x.name}@${x.line}`)).not.toContain('MAX@4');
    for (const x of r['main.c'].refs) expect(x.col).toBeGreaterThan(0);
  });

  it('no two symbols share a name and line', () => {
    for (const fs of Object.values(r)) {
      const keys = fs.symbols.map((s) => `${s.kind}:${s.name}:${s.range[0]}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('unbalanced braces in #if branches or an unterminated file do not hang or throw', () => {
    const t = idx({ 'a.c': '#ifdef X\nint f(void) {\n#else\nint f(int a) {\n#endif\n  return 1;\n}\nint g(void) {\n' });
    expect(t['a.c'].symbols.map((s) => s.name)).toContain('f');
  });
});

describe('C++', () => {
  const files = {
    'box.hpp': `#pragma once
#include <vector>
namespace geo {
template <typename T>
class Box {
 public:
  Box() : v_{} {}
  explicit Box(T v) : v_(v) {}
  ~Box() = default;
  T get() const { return v_; }
  void set(T v);
  bool operator==(const Box& o) const { return v_ == o.v_; }
  operator bool() const { return true; }
 private:
  T v_;
  int n{0};
};
template <typename T>
void Box<T>::set(T v) { v_ = v; }
template <typename T> T twice(T x) { return x + x; }
enum class Mode : int { Fast, Slow };
using IntBox = Box<int>;
struct Point { double x, y; double len() const; };
}
namespace a::b { int deep = 1; }
namespace { int hidden = 2; }
extern "C" {
int c_api(int x);
int c_impl(int x) { return x; }
}
`,
    'main.cpp': `#include "box.hpp"
double geo::Point::len() const { return x * y; }
int main() {
  geo::Box<int> b(3);
  auto f = [](int x) { return x; };
  int big = 1'000'000;
  char c = '{';
  const char* raw = R"x(} namespace { )x";
  b.set(f(big + c));
  return b.get() > 0 ? 0 : 1;
}
`,
  };
  const r = idx(files);

  it('namespaces, class templates, constructors, destructors, operators, methods, out-of-class members', () => {
    expect(summary(r['box.hpp'])).toEqual([
      'namespace geo@3-24',
      'template Box@4-17',
      'method Box@7<Box',
      'method Box@8<Box',
      'method get@10<Box',
      'method operator==@12<Box',
      'method operator bool@13<Box',
      'variable v_@15<Box',
      'variable n@16<Box',
      'method set@18-19<Box',
      'template twice@20',
      'enum Mode@21',
      'variable Fast@21<Mode',
      'variable Slow@21<Mode',
      'typedef IntBox@22',
      'struct Point@23',
      'variable x@23<Point',
      'variable y@23<Point',
      'namespace a::b@25',
      'variable deep@25',
      'variable hidden@26',
      'function c_impl@29',
    ]);
  });

  it('A::f defined outside its class is a method with the class as parent; a defaulted destructor and prototypes add nothing', () => {
    expect(summary(r['main.cpp'])).toEqual(['method len@2<Point', 'function main@3-11']);
    expect(r['box.hpp'].symbols.some((s) => s.name === '~Box' || s.name === 'c_api')).toBe(false);
  });

  it('anonymous-namespace members are not exported; the rest of the namespace is flat (no parent)', () => {
    const find = (n: string) => r['box.hpp'].symbols.find((s) => s.name === n)!;
    expect(find('hidden').exported).toBe(false);
    expect(find('twice').parent).toBeUndefined();
    expect(find('c_impl').parent).toBeUndefined();
  });

  it('string, raw string, character and digit-separator contents never open scopes', () => {
    expect(names(r['main.cpp'], 'function')).toEqual(['main']);
  });

  it('references resolve across files', () => {
    const refs = r['main.cpp'].refs.map((x) => `${x.name}@${x.line}`);
    expect(refs).toEqual(expect.arrayContaining(['Point@2', 'Box@4', 'set@9', 'get@10']));
    expect(r['main.cpp'].imports[0].resolvedFile).toBe('box.hpp');
  });

  it('a brace initializer in a constructor initializer list is not the constructor body', () => {
    const t = idx({ 'a.cpp': 'struct S {\n  int a_, b_;\n  S() : a_{1}, b_{2} {}\n  int sum() const { return a_ + b_; }\n};\n' });
    expect(summary(t['a.cpp'])).toEqual(['struct S@1-5', 'variable a_@2<S', 'variable b_@2<S', 'method S@3<S', 'method sum@4<S']);
  });

  it('struct with methods stays a struct; a plain class is a class; Outer::Inner nesting keeps the inner parent', () => {
    const t = idx({ 'a.cpp': 'class A { public: void f() {} struct In { int v; }; };\nstruct B { void g() {} };\n' });
    expect(summary(t['a.cpp'])).toEqual(['class A@1', 'method f@1<A', 'struct In@1<A', 'variable v@1<In', 'struct B@2', 'method g@2<B']);
  });
});

describe('buildContentIndex', () => {
  const files = {
    'util.h': '#define N 3\nint add(int a, int b);\n',
    'main.c': '#include "util.h"\nint add(int a, int b) { return a + b; }\nint main(void) { return add(N, 1); }\n',
  };
  it('indexes C files next to the other kinds, with defs for top-level names', () => {
    const index = buildContentIndex({ ...files, 'x.js': 'export function f() {}\n' });
    expect(Object.keys(index.files).sort()).toEqual(['main.c', 'util.h', 'x.js']);
    expect(index.defs.add).toEqual([{ file: 'main.c', range: [2, 2] }]);
    expect(index.defs.N).toEqual([{ file: 'util.h', range: [1, 1] }]);
    expect(index.defs.f).toBeDefined();
  });

  it('a `typedef struct Tag { … } Tag;` is one symbol (the Outline keys symbols by name and line)', () => {
    const index = buildContentIndex({ 'a.h': 'typedef struct Entry {\n  int k;\n} Entry;\ntypedef struct Entry Alias;\n' });
    const names = index.files['a.h'].symbols.filter((s) => s.kind !== 'variable').map((s) => `${s.kind} ${s.name}@${s.range[0]}`);
    expect(names).toEqual(['struct Entry@1', 'typedef Alias@4']);
    for (const f of Object.values(index.files)) {
      const keys = f.symbols.map((s) => `${s.name}${s.range[0]}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('hand-listed symbols win over generated ones with the same name and overlapping lines', () => {
    const index = buildContentIndex(files, [{ file: 'main.c', name: 'main', kind: 'function', range: [3, 3], exported: true }]);
    expect(index.files['main.c'].symbols.filter((s) => s.name === 'main')).toHaveLength(1);
    const added = buildContentIndex(files, [{ file: 'util.h', name: 'add', kind: 'function', range: [2, 2], exported: true }]);
    expect(added.files['util.h'].symbols.map((s) => s.name)).toContain('add');
  });

  it('a pickable answer: every function of main.c resolves through defs', () => {
    const index = buildContentIndex(files);
    for (const s of index.files['main.c'].symbols.filter((x) => x.kind === 'function')) expect(index.defs[s.name]?.some((d) => d.file === 'main.c')).toBe(true);
  });
});

// Developer cross-check against clang's own AST: function definitions of self-contained sources (skipped without clang).
const clang = spawnSync('clang', ['--version']).status === 0;
describe.skipIf(!clang)('agrees with clang on function definitions', () => {
  const walk = (node: any, out: { name: string }[]) => {
    if (node.kind === 'FunctionDecl' || node.kind === 'CXXMethodDecl' || node.kind === 'CXXConstructorDecl' || node.kind === 'CXXDestructorDecl' || node.kind === 'FunctionTemplateDecl') {
      const body = node.kind === 'FunctionTemplateDecl' ? node.inner?.some((n: any) => n.inner?.some((m: any) => m.kind === 'CompoundStmt')) : node.inner?.some((n: any) => n.kind === 'CompoundStmt');
      if (body && !node.isImplicit && node.name) out.push({ name: node.name });
    }
    for (const n of node.inner ?? []) walk(n, out);
  };
  const defs = (file: string, text: string, args: string[]) => {
    const dir = mkdtempSync(join(tmpdir(), 'inkling-cidx-'));
    try {
      writeFileSync(join(dir, file), text);
      const p = spawnSync('clang', [...args, '-fsyntax-only', '-Xclang', '-ast-dump=json', join(dir, file)], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      const out: { name: string }[] = [];
      walk(JSON.parse(p.stdout), out);
      return out;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const ours = (file: string, text: string) =>
    (idx({ [file]: text })[file].symbols.filter((s) => ['function', 'method', 'template'].includes(s.kind)).map((s) => s.name.replace(/^operator.*/, 'operator'))).sort();

  it('C', () => {
    const text = 'static int sq(int x) { return x * x; }\nint add(int a, int b) { return a + b; }\nstruct S { int v; };\nint get(struct S *s) { return s->v; }\nint main(void) { return add(sq(2), get(0)) > 0; }\n';
    expect(defs('a.c', text, ['-xc']).map((d) => d.name).sort()).toEqual(ours('a.c', text));
  });
  it('C++', () => {
    const text = 'namespace n { int f(int x) { return x; } }\nstruct P { int a; P() : a(0) {} int get() const { return a; } ~P() {} };\ntemplate <class T> T id(T x) { return x; }\nint main() { P p; return n::f(id(p.get())); }\n';
    const uniq = (xs: string[]) => [...new Set(xs.map((n) => n.replace(/^~/, '')))].sort();
    const got = uniq(defs('a.cpp', text, ['-xc++', '-std=c++20']).map((d) => d.name));
    expect(got).toEqual(['P', 'f', 'get', 'id', 'main']);
    expect(uniq(ours('a.cpp', text))).toEqual(got);
  });
});
