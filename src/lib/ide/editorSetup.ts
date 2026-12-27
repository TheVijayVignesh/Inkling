// Shared CodeMirror look and behaviour for every read-only code view (The Study, lesson snippets).
// The editor is never decorated: no texture, filters, animation or cursor blink.
import { EditorState, type Extension } from '@codemirror/state';
import { EditorView, drawSelection, keymap } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { sql, PostgreSQL } from '@codemirror/lang-sql';
import { cpp } from '@codemirror/lang-cpp';
import { python } from '@codemirror/lang-python';
import { rust } from '@codemirror/lang-rust';
import type { Language } from '../types';
import { defaultKeymap, history, historyKeymap, indentWithTab, standardKeymap } from '@codemirror/commands';
import { tags as t } from '@lezer/highlight';
import { CODE_VARS as C } from './codeColors';

export const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword, t.bool, t.null], color: C.keyword },
  { tag: [t.string, t.special(t.string), t.regexp], color: C.string },
  { tag: [t.number], color: C.number },
  { tag: [t.comment, t.lineComment, t.blockComment], color: C.comment },
  { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName)], color: C.function },
  // Svelte markup and SQL (M9): element names like keywords, attribute names like functions, SQL types like keywords.
  { tag: [t.tagName, t.typeName], color: C.keyword },
  { tag: [t.attributeName], color: C.function },
]);

// C and C++ (E3): one grammar (the Lezer C++ parser, which also parses C). Modifiers (static, const, inline), preprocessor
// directives and character literals are only styled here, so JavaScript, Svelte and SQL highlighting stay as they were.
const nativeHighlight = HighlightStyle.define([
  { tag: [t.modifier, t.processingInstruction, t.self], color: C.keyword },
  { tag: [t.character], color: C.string },
]);
function nativeSyntax(): Extension {
  return [cpp(), syntaxHighlighting(nativeHighlight)];
}

// Python: the Lezer Python grammar. It tags `def` names as definitions (not as functions), decorators' `@` as meta and class names as
// className; those are only styled here, so the other tracks keep their highlighting and no palette colour is added.
const pyHighlight = HighlightStyle.define([
  { tag: [t.definition(t.variableName)], color: C.function },
  { tag: [t.meta], color: C.function },
  { tag: [t.className], color: C.keyword },
]);
function pySyntax(): Extension {
  return [python(), syntaxHighlighting(pyHighlight)];
}

// Rust: the Lezer Rust grammar. Modifiers (pub, mut, unsafe, move), `self`, char literals, macro names (`println!`) and lifetimes
// (`'a`) are only styled here, from the existing palette, so the other tracks keep their highlighting.
const rustHighlight = HighlightStyle.define([
  { tag: [t.modifier, t.self, t.special(t.variableName)], color: C.keyword },
  { tag: [t.character], color: C.string },
  { tag: [t.macroName], color: C.function },
]);
function rustSyntax(): Extension {
  return [rust(), syntaxHighlighting(rustHighlight)];
}

/** What highlights a file: the grammar `languageFor` picks, by extension (testable without a DOM). */
export type SyntaxId = 'js' | 'ts' | 'jsx' | 'tsx' | 'svelte' | 'sql' | 'c' | 'cpp' | 'py' | 'rust';
/** C source and header extensions; C++ ones (`.h` is C: a header named `.h` in a C++ repo still highlights well as C). */
const C_FILE = /\.(c|h)$/i;
const CPP_FILE = /\.(cpp|cc|cxx|hpp|hh|ipp|c\+\+|h\+\+)$/i;
const PY_FILE = /\.(py|pyi|pyw)$/i;
const RS_FILE = /\.rs$/i;
export function syntaxIdFor(file: string): SyntaxId {
  if (/\.sql$/.test(file)) return 'sql';
  if (/\.svelte$/.test(file)) return 'svelte';
  if (/\.ts$/.test(file)) return 'ts';
  if (/\.jsx$/.test(file)) return 'jsx';
  if (/\.tsx$/.test(file)) return 'tsx';
  if (C_FILE.test(file)) return 'c';
  if (CPP_FILE.test(file)) return 'cpp';
  if (PY_FILE.test(file)) return 'py';
  if (RS_FILE.test(file)) return 'rust';
  return 'js';
}

/** Syntax for a repo file (by extension) or, without one, JavaScript. */
export function languageFor(file: string): Extension {
  if (/\.sql$/.test(file)) return sql({ dialect: PostgreSQL });
  if (C_FILE.test(file) || CPP_FILE.test(file)) return nativeSyntax();
  if (PY_FILE.test(file)) return pySyntax();
  if (RS_FILE.test(file)) return rustSyntax();
  if (/\.svelte$/.test(file)) return svelteSyntax();
  if (/\.ts$/.test(file)) return javascript({ typescript: true });
  if (/\.jsx$/.test(file)) return javascript({ jsx: true });
  if (/\.tsx$/.test(file)) return javascript({ jsx: true, typescript: true });
  return javascript();
}

/** Svelte components as HTML: <script> as JavaScript (TypeScript with lang="ts"), <style> as CSS. */
function svelteSyntax(): Extension {
  const ts = javascript({ typescript: true }).language.parser;
  return html({ nestedLanguages: [{ tag: 'script', attrs: (a) => a.lang === 'ts', parser: ts }], autoCloseTags: false });
}

/** Syntax for a lesson or question snippet in a track: SQL; C and C++; Python; Rust; Svelte when it is markup (SvelteKit files stay JS); React as TSX (plain JSX reads the same); JS. */
export function snippetLanguage(code: string, track: Language = 'js'): Extension {
  if (track === 'sql') return sql({ dialect: PostgreSQL });
  if (track === 'c' || track === 'cpp') return nativeSyntax();
  if (track === 'py') return pySyntax();
  if (track === 'react') return javascript({ jsx: true, typescript: true });
  if (track === 'rust') return rustSyntax();
  if (track === 'svelte' && /^\s*</.test(code)) return svelteSyntax();
  return javascript();
}

export const editorTheme = EditorView.theme({
  '&': { height: '100%', fontSize: 'var(--code-size)', backgroundColor: C.background, color: C.text },
  '.cm-scroller': { fontFamily: 'var(--font-code)', lineHeight: '1.5' },
  '.cm-content': { caretColor: C.text, padding: '6px 0' },
  '.cm-gutters': { backgroundColor: C.background, color: C.comment, borderRight: `2px solid ${C.text}` },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 10px 0 8px', cursor: 'pointer', minWidth: '3ch' },
  '.cm-activeLineGutter': { backgroundColor: C.background, color: C.text, fontWeight: '700' },
  '&.cm-focused': { outline: 'none' },
  '.cm-cursor': { borderLeftWidth: '2px', borderLeftColor: C.text },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: C.selection },
  '.cm-pin-layer .cm-pinned': { backgroundColor: C.pinned },
  // Find in file (Mod+F). Matches: light yellow + outline, so they don't rely on color alone.
  '.cm-searchMatch': { backgroundColor: C.match, outline: `1px solid ${C.text}` },
  '.cm-searchMatch-selected': { backgroundColor: C.selection, outline: `2px solid ${C.text}` },
  '.cm-panels': { backgroundColor: C.background, color: C.text },
  '.cm-panels.cm-panels-top': { borderBottom: `2px solid ${C.text}` },
  '.cm-search': { fontFamily: 'var(--font-ui)', fontWeight: '700', fontSize: '14px', padding: '6px 8px' },
  '.cm-search input, .cm-search button': { fontFamily: 'inherit', fontWeight: 'inherit', fontSize: '14px', color: C.text },
  '.cm-search .cm-textfield': { border: `2px solid ${C.text}`, borderRadius: '4px', padding: '2px 6px', backgroundColor: C.background },
  '.cm-search .cm-button': {
    backgroundImage: 'none',
    backgroundColor: 'var(--info)',
    color: 'var(--on-fill)',
    border: `2px solid ${C.text}`,
    borderRadius: '4px',
    padding: '2px 8px',
  },
  '.cm-search label': { fontSize: '14px' },
  '.cm-search button[name=close]': { fontSize: '20px', color: C.text, padding: '0 6px' },
  '.cm-pin-gutter .cm-gutterElement': { width: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
});


/** Read-only code view: highlighting (`syntax`, JavaScript by default), theme, no cursor blink, standard cursor keys. */
export function readOnlyCode(syntax: Extension = javascript()): Extension[] {
  return [
    drawSelection({ cursorBlinkRate: 0 }),
    EditorState.readOnly.of(true),
    syntax,
    syntaxHighlighting(highlight),
    editorTheme,
    keymap.of(standardKeymap),
  ];
}

/** Editable code (the "Watch it run" snippet the lesson asks you to change): same look, with undo, Tab to indent and a blinking-free cursor. */
export function editableCode(syntax: Extension = javascript()): Extension[] {
  return [
    drawSelection({ cursorBlinkRate: 0 }),
    history(),
    syntax,
    syntaxHighlighting(highlight),
    editorTheme,
    keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
  ];
}
