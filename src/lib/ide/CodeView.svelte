<script lang="ts">
  // Read-only CodeMirror 6 viewer. The editor is never decorated: no texture, filters, animation or cursor blink.
  import { onMount, untrack } from 'svelte';
  import { EditorState, StateEffect, StateField, type Extension } from '@codemirror/state';
  import {
    EditorView,
    GutterMarker,
    gutter,
    highlightActiveLineGutter,
    keymap,
    layer,
    lineNumbers,
    RectangleMarker,
  } from '@codemirror/view';
  import { openSearchPanel, search, searchKeymap } from '@codemirror/search';
  import type { Study } from './study.svelte';
  import { identifierAt } from './symbols';
  import { languageFor, readOnlyCode } from './editorSetup';

  let { study }: { study: Study } = $props();

  let host: HTMLDivElement;
  let view: EditorView | undefined;
  const states = new Map<string, EditorState>();
  /** Files whose state was just created (possibly with a restored cursor) and still need scrolling to it. */
  const fresh = new Set<string>();
  let shownFile: string | null = null;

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
      s.style.cssText = 'display:block;width:8px;height:8px;background:var(--code-text);transform:rotate(45deg)';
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

  const extensions = (file: string): Extension[] => [
    lineClick,
    pinGutter,
    highlightActiveLineGutter(),
    readOnlyCode(languageFor(file)),
    pinField,
    pinLayer,
    EditorView.contentAttributes.of({ 'aria-label': 'Code', 'aria-readonly': 'true' }),
    keymap.of([
      { key: 'F12', run: () => (study.goToDefinition(), true) },
      { key: 'Shift-F12', run: () => (study.findReferences(), true) },
    ]),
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
      s = EditorState.create({ doc, selection, extensions: extensions(file) });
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
