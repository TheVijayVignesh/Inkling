// E3: which grammar highlights which file or snippet, and what the C/C++ grammar tags (no DOM needed).
import { describe, expect, it } from 'vitest';
import { highlightTree, classHighlighter } from '@lezer/highlight';
import { cpp } from '@codemirror/lang-cpp';
import { python } from '@codemirror/lang-python';
import type { Extension } from '@codemirror/state';
import type { LanguageSupport } from '@codemirror/language';
import { languageFor, snippetLanguage, syntaxIdFor } from '../../src/lib/ide/editorSetup';
import { symbolKindLabel } from '../../src/lib/ide/symbols';
import type { SymbolKind } from '../../src/lib/types';

/** The LanguageSupport inside an extension (`languageFor` may wrap it with a highlight style). */
function supportOf(ext: Extension): LanguageSupport | undefined {
  const found = (e: Extension): LanguageSupport | undefined => {
    if (e && typeof e === 'object' && 'language' in e && 'support' in e) return e as LanguageSupport;
    if (Array.isArray(e)) for (const x of e) { const r = found(x); if (r) return r; }
    return undefined;
  };
  return found(ext);
}
const nameOf = (ext: Extension) => supportOf(ext)?.language.name;

describe('syntaxIdFor (file name to grammar)', () => {
  it.each([
    ['main.c', 'c'], ['util.h', 'c'], ['SRC/Main.C', 'c'],
    ['main.cpp', 'cpp'], ['a.cc', 'cpp'], ['a.cxx', 'cpp'], ['box.hpp', 'cpp'], ['box.hh', 'cpp'], ['box.ipp', 'cpp'],
    ['main.py', 'py'], ['pkg/__init__.py', 'py'], ['stubs.pyi', 'py'], ['MAIN.PY', 'py'], ['notes.pyc', 'js'], ['python.txt', 'js'],
    ['index.js', 'js'], ['x.mjs', 'js'], ['x.ts', 'ts'], ['App.svelte', 'svelte'], ['schema.sql', 'sql'], ['README', 'js'],
  ])('%s -> %s', (file, id) => expect(syntaxIdFor(file)).toBe(id));
});

describe('Python files and snippets', () => {
  it('use the Lezer Python grammar, by .py extension and by track', () => {
    for (const f of ['main.py', 'pkg/__init__.py', 'stubs.pyi']) expect(nameOf(languageFor(f)), f).toBe('python');
    expect(nameOf(snippetLanguage('print(1)', 'py'))).toBe('python');
    expect(nameOf(snippetLanguage('x = 1', 'js'))).toBe('javascript');
  });
  const classes = (code: string) => {
    const tree = python().language.parser.parse(code);
    const out: Record<string, string> = {};
    highlightTree(tree, classHighlighter, (from, to, cls) => { out[code.slice(from, to)] = cls; });
    return out;
  };
  it('tags keywords, strings (f-strings too), comments, numbers, booleans, None, defined names, decorators and class names', () => {
    const c = classes('@cache\nclass Box(Base):\n    def go(self, n=3):\n        # note\n        if n and not None or True:\n            return f"{n}!" + "s" + str(1.5)\n');
    for (const kw of ['class', 'def', 'if', 'and', 'not', 'or', 'return', 'None']) expect(c[kw], kw).toContain('tok-keyword');
    expect(c['"s"']).toContain('tok-string');
    expect(c['f"']).toContain('tok-string2');
    expect(c['# note']).toContain('tok-comment');
    expect(c['3']).toContain('tok-number');
    expect(c['1.5']).toContain('tok-number');
    expect(c['True']).toContain('tok-bool');
    expect(c['go']).toContain('tok-definition');
    expect(c['Box']).toContain('tok-className');
    expect(c['@']).toContain('tok-meta');
  });
});

describe('languageFor / snippetLanguage', () => {
  it('C and C++ files and snippets use the C++ grammar (it parses C)', () => {
    for (const f of ['main.c', 'x.h', 'main.cpp', 'box.hpp']) expect(nameOf(languageFor(f)), f).toBe('cpp');
    expect(nameOf(snippetLanguage('int main(void) { return 0; }', 'c'))).toBe('cpp');
    expect(nameOf(snippetLanguage('int main() { return 0; }', 'cpp'))).toBe('cpp');
  });
  it('the other tracks keep their grammars', () => {
    expect(nameOf(languageFor('index.js'))).toBe('javascript');
    expect(nameOf(languageFor('x.ts'))).toBe('typescript');
    expect(nameOf(languageFor('schema.sql'))).toBe('sql');
    expect(nameOf(snippetLanguage('select 1;', 'sql'))).toBe('sql');
    expect(nameOf(snippetLanguage('const a = 1;', 'js'))).toBe('javascript');
    expect(nameOf(snippetLanguage('const a = 1;'))).toBe('javascript');
    expect(nameOf(snippetLanguage('<p>hi</p>', 'svelte'))).toBe('html');
    expect(nameOf(snippetLanguage('const a = 1;', 'svelte'))).toBe('javascript');
  });
});

describe('the C/C++ grammar tags what the editor colours', () => {
  const classes = (code: string) => {
    const tree = cpp().language.parser.parse(code);
    const out: Record<string, string> = {};
    highlightTree(tree, classHighlighter, (from, to, cls) => { out[code.slice(from, to)] = cls; });
    return out;
  };
  it('C: keywords, strings, comments, preprocessor, numbers, types', () => {
    const c = classes('#include <stdio.h>\n// hi\nint main(void) {\n  const char *s = "x";\n  return 42;\n}\n');
    expect(c['return']).toContain('tok-keyword');
    expect(c['"x"']).toContain('tok-string');
    expect(c['// hi']).toContain('tok-comment');
    expect(c['42']).toContain('tok-number');
    expect(c['int']).toContain('tok-typeName');
    expect(Object.keys(c).some((k) => k.startsWith('#include') || k === 'include')).toBe(true);
  });
  it('C++: class, template, namespace, auto', () => {
    const c = classes('namespace ns { template <typename T> class Box { public: T v; }; }\nauto x = std::move(y);\n');
    expect(c['namespace']).toContain('tok-keyword');
    expect(c['template']).toContain('tok-keyword');
    expect(c['class']).toContain('tok-keyword');
    expect(c['auto']).toContain('tok-keyword');
  });
});

describe('symbol outline kind labels', () => {
  it('short labels for the new kinds, unchanged for the old ones', () => {
    const want: Partial<Record<SymbolKind, string>> = {
      function: 'fn', variable: 'var', struct: 'struct', enum: 'enum', typedef: 'type', macro: '#def', namespace: 'ns', template: 'tmpl',
      class: 'class', method: 'method', table: 'table',
    };
    for (const [k, v] of Object.entries(want)) expect(symbolKindLabel(k as SymbolKind), k).toBe(v);
  });
});
