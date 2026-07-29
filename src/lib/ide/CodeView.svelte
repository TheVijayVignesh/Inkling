<script lang="ts">
  // Read-only CodeMirror 6 viewer. The editor is never decorated: no texture, filters, animation or cursor blink.
  import { onMount, untrack } from 'svelte';
  import { EditorState, StateEffect, StateField, type Extension } from '@codemirror/state';
  import {
    EditorView,
    GutterMarker,
    drawSelection,
    gutter,
    highlightActiveLineGutter,
    keymap,
    layer,
    lineNumbers,
    RectangleMarker,
  } from '@codemirror/view';
  import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
  import { javascript } from '@codemirror/lang-javascript';
  import { standardKeymap } from '@codemirror/commands';
  import { openSearchPanel, search, searchKeymap } from '@codemirror/search';
  import { tags as t } from '@lezer/highlight';
  import type { Study } from './study.svelte';
  import { identifierAt } from './symbols';
  import { CODE_COLORS as C } from './codeColors';

  let { study }: { study: Study } = $props();

  let host: HTMLDivElement;
  let view: EditorView | undefined;
  const states = new Map<string, EditorState>();
  /** Files whose state was just created (possibly with a restored cursor) and still need scrolling to it. */
  const fresh = new Set<string>();
  let shownFile: string | null = null;

  const highlight = HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword, t.bool, t.null], color: C.keyword },
    { tag: [t.string, t.special(t.string), t.regexp], color: C.string },
    { tag: [t.number], color: C.number },
    { tag: [t.comment, t.lineComment, t.blockComment], color: C.comment },
    { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName)], color: C.function },
  ]);

  const editorTheme = EditorView.theme({
    '&': { height: '100%', fontSize: 'var(--code-size)', backgroundColor: C.background, color: C.text },
    '.cm-scroller': { fontFamily: 'var(--font-code)', lineHeight: '1.5' },
    '.cm-content': { caretColor: C.text, padding: '6px 0' },
    '.cm-gutters': { backgroundColor: C.background, color: C.comment, borderRight: `2px solid ${C.text}` },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 10px 0 8px', cursor: 'pointer', minWidth: '3ch' },
    '.cm-activeLineGutter': { backgroundColor: C.background, color: C.text, fontWeight: '700' },
    '&.cm-focused': { outline: 'none' },
    '.cm-cursor': { borderLeftWidth: '2px', borderLeftColor: C.text },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: C.selection },
    '.cm-pin-layer .cm-pinned': { backgroundColor: 'var(--highlight)' },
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
      border: `2px solid ${C.text}`,
      borderRadius: '4px',
      padding: '2px 8px',
    },
    '.cm-search label': { fontSize: '14px' },
    '.cm-search button[name=close]': { fontSize: '20px', color: C.text, padding: '0 6px' },
    '.cm-pin-gutter .cm-gutterElement': { width: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  });

  // Pinned line ranges for the current file, pushed in from study.pins.
  const setPins = StateEffect.define<[number, number][]>();
  const pinField = StateField.define<[number, number][]>({
    create: () => [],
    update: (v, tr) => tr.effects.reduce((acc, e) => (e.is(setPins) ? e.value : acc), v),
  });
  const pinLines = (state: EditorState): Set<number> => {
    const lines = new Set<number>();
    for (const [a, b] of state.field(pinField)) for (let l = a; l <= Math.min(b, state.doc.lines); l++) lines.add(l);
    return lines;
  };
  // Pin tint as its own layer beneath the selection layer (stacking asserted in tests/e2e/study.spec.ts), so a selection
  // on a pinned line shows the opaque selection color instead of the two blending (which would drop text contrast).
  const pinLayer = layer({
    above: false,
    class: 'cm-pin-layer',
    markers(v) {
      const lines = pinLines(v.state);
      if (!lines.size) return [];
      const scroll = v.scrollDOM.getBoundingClientRect();
      const baseLeft = scroll.left - v.scrollDOM.scrollLeft;
      const baseTop = scroll.top - v.scrollDOM.scrollTop;
      const left = v.contentDOM.getBoundingClientRect().left - baseLeft;
      const width = Math.max(v.contentDOM.clientWidth, v.scrollDOM.clientWidth - left);
      const out: RectangleMarker[] = [];
      for (const { from, to } of v.visibleRanges) {
        for (let pos = from; pos <= to; ) {
          const line = v.state.doc.lineAt(pos);
          if (lines.has(line.number)) {
            const block = v.lineBlockAt(line.from);
            out.push(new RectangleMarker('cm-pinned', left, v.documentTop + block.top - baseTop, width, block.height));
          }
          pos = line.to + 1;
        }
      }
      return out;
    },
    update: (u) =>
      u.docChanged || u.viewportChanged || u.geometryChanged || u.transactions.some((tr) => tr.effects.some((e) => e.is(setPins))),
  });
  class PinMarker extends GutterMarker {
    toDOM() {
      const s = document.createElement('span');
      s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'display:block;width:8px;height:8px;background:#111;transform:rotate(45deg)';
      return s;
    }
  }
  const pinMarker = new PinMarker();
  const pinGutter = gutter({
    class: 'cm-pin-gutter',
    lineMarker: (v, line) => (pinLines(v.state).has(v.state.doc.lineAt(line.from).number) ? pinMarker : null),
    lineMarkerChange: (u) => u.transactions.some((tr) => tr.effects.some((e) => e.is(setPins))),
  });

  // Click a line number to select that line; Shift+click extends the selection.
  const lineClick = lineNumbers({
    domEventHandlers: {
      mousedown(v, line, event) {
        const doc = v.state.doc;
        const clicked = doc.lineAt(line.from).number;
        const from = (event as MouseEvent).shiftKey ? doc.lineAt(v.state.selection.main.anchor).number : clicked;
        const sel =
          clicked >= from
            ? { anchor: doc.line(from).from, head: doc.line(clicked).to }
            : { anchor: doc.line(from).to, head: doc.line(clicked).from };
        v.dispatch({ selection: sel });
        v.focus();
        return true;
      },
    },
  });

  function syncSelection(state: EditorState) {
    const sel = state.selection.main;
    const a = state.doc.lineAt(sel.from).number;
    let b = state.doc.lineAt(sel.to).number;
    // A selection ending at the very start of a non-empty line does not include that line.
    // (An empty line's start is also its end, so selecting down to it includes it.)
    const last = state.doc.line(b);
    if (b > a && last.from === sel.to && last.length > 0) b--;
    study.cursorLine = state.doc.lineAt(sel.head).number;
    study.selectedLines = [a, b];
    const line = state.doc.lineAt(sel.head);
    study.word = identifierAt(line.text, sel.head - line.from)?.name ?? null;
  }

  const extensions = (): Extension[] => [
    lineClick,
    pinGutter,
    highlightActiveLineGutter(),
    drawSelection({ cursorBlinkRate: 0 }),
    EditorState.readOnly.of(true),
    javascript(),
    syntaxHighlighting(highlight),
    editorTheme,
    pinField,
    pinLayer,
    EditorView.contentAttributes.of({ 'aria-label': 'Code', 'aria-readonly': 'true' }),
    keymap.of([
      { key: 'F12', run: () => (study.goToDefinition(), true) },
      { key: 'Shift-F12', run: () => (study.findReferences(), true) },
    ]),
    // Cursor motion and selection (arrows, Home/End, Page keys, Mod-Home/End, select all). Edits are blocked by readOnly.
    keymap.of(standardKeymap),
    // Find in the current file (Mod+F, Enter/F3 next, Shift+Enter previous, Escape closes). No replace: the view is read-only.
    search({ top: true }),
    keymap.of(searchKeymap),
    EditorView.domEventHandlers({
      mousedown(event, v) {
        if (!(event.metaKey || event.ctrlKey) || event.button !== 0) return false;
        const pos = v.posAtCoords({ x: event.clientX, y: event.clientY });
        if (pos == null) return false;
        const line = v.state.doc.lineAt(pos);
        const word = identifierAt(line.text, pos - line.from);
        if (!word) return false;
        event.preventDefault();
        study.goToDefinition(word.name);
        return true;
      },
    }),
    EditorView.updateListener.of((u) => {
      if (!(u.selectionSet || u.docChanged)) return;
      syncSelection(u.state);
      const { anchor, head } = u.state.selection.main;
      if (shownFile) study.rememberCursor(shownFile, { anchor, head });
    }),
  ];

  function stateFor(file: string): EditorState {
    let s = states.get(file);
    if (!s) {
      const doc = study.repo.files[file] ?? '';
      const saved = study.cursors[file];
      const selection = saved ? { anchor: Math.min(saved.anchor, doc.length), head: Math.min(saved.head, doc.length) } : undefined;
      s = EditorState.create({ doc, selection, extensions: extensions() });
      states.set(file, s);
      fresh.add(file);
    }
    return s;
  }

  function showFile(file: string | null) {
    if (!view || file === shownFile) return;
    if (shownFile) states.set(shownFile, view.state);
    shownFile = file;
    if (file) {
      view.setState(stateFor(file));
      const restore = fresh.delete(file) && !!study.cursors[file];
      view.dispatch({
        effects: [
          setPins.of(study.pinsIn(file)),
          ...(restore ? [EditorView.scrollIntoView(view.state.selection.main.head, { y: 'center' })] : []),
        ],
      });
      syncSelection(view.state);
    }
  }

  onMount(() => {
    view = new EditorView({ parent: host, state: EditorState.create({ doc: '' }) });
    showFile(study.active);
    return () => view?.destroy();
  });

  $effect(() => {
    const file = study.active;
    untrack(() => showFile(file));
  });

  $effect(() => {
    const file = study.active;
    const ranges = file ? study.pinsIn(file) : [];
    untrack(() => {
      if (view && file === shownFile) view.dispatch({ effects: setPins.of(ranges) });
    });
  });

  $effect(() => {
    if (study.findRequest === 0) return;
    untrack(() => view && openSearchPanel(view));
  });

  $effect(() => {
    const r = study.reveal;
    if (r) untrack(() => revealAt(r));
  });

  function revealAt(r: NonNullable<Study['reveal']>) {
    if (!view) return;
    showFile(r.file);
    const doc = view.state.doc;
    const line = doc.line(Math.max(1, Math.min(r.line, doc.lines)));
    let anchor = line.from;
    let head = line.from;
    if (r.toLine) {
      head = doc.line(Math.max(1, Math.min(r.toLine, doc.lines))).to;
    } else if (r.col) {
      anchor = Math.min(line.to, line.from + r.col - 1);
      head = Math.min(line.to, anchor + (r.length ?? 0));
    }
    view.dispatch({ selection: { anchor, head }, effects: EditorView.scrollIntoView(anchor, { y: 'center' }) });
    if (r.focus !== false) view.focus();
  }
</script>

<div class="code-view" bind:this={host} data-testid="code-view"></div>

<style>
  .code-view {
    height: 100%;
    min-height: 0;
  }
  .code-view :global(.cm-editor) {
    height: 100%;
  }
</style>
