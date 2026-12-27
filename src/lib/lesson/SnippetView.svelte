<script lang="ts">
  // Code block for lessons and questions: read-only unless `editable`. With `pickLine`, clicking a line (or its number) or moving the
  // cursor with the keyboard picks that line, for spot-the-error answers.
  import { onMount, untrack } from 'svelte';
  import { Compartment, EditorState, type Extension } from '@codemirror/state';
  import { EditorView, lineNumbers, Decoration } from '@codemirror/view';
  import { editableCode, readOnlyCode, snippetLanguage } from '../ide/editorSetup';
  import { track } from '../track.svelte';
  import type { Language } from '../types';
  import { CODE_VARS as C } from '../ide/codeColors';

  interface Props {
    code: string;
    label: string;
    pickLine?: (line: number) => void;
    /** Lines to mark as the answer (shown after "Show answer"). */
    markLines?: number[];
    /** A previously picked line to show (restored answer). */
    initialPick?: number | null;
    /** The snippet's track (highlighting); defaults to the active track (pages make their item's track active). */
    lang?: Language;
    /** (M10) Lines about to run in "Watch it run": tinted, with a thick bar, and scrolled into view. */
    runLines?: number[];
    /** Let the learner edit the code; `onedit` gets every change. */
    editable?: boolean;
    onedit?: (code: string) => void;
  }

  let { code, label, pickLine, markLines = [], initialPick = null, lang, runLines = [], editable = false, onedit }: Props = $props();
  let host: HTMLDivElement;
  let view: EditorView | undefined;
  // svelte-ignore state_referenced_locally
  let picked = $state<number | null>(initialPick);
  const marksSlot = new Compartment();

  function lineMarks(answer: number[], pick: number | null, run: number[] = []): Extension {
    return EditorView.decorations.of((v) => {
      const n = v.state.doc.lines;
      const ranges = [
        ...run.filter((l) => l >= 1 && l <= n).map((l) => Decoration.line({ class: 'cm-run-line' }).range(v.state.doc.line(l).from)),
        ...(pick && pick <= n ? [Decoration.line({ class: 'cm-picked-line' }).range(v.state.doc.line(pick).from)] : []),
        ...answer.filter((l) => l <= n).map((l) => Decoration.line({ class: 'cm-answer-line' }).range(v.state.doc.line(l).from)),
      ];
      return Decoration.set(ranges, true);
    });
  }

  onMount(() => {
    const canPick = !!pickLine;
    view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: code,
        extensions: [
          lineNumbers({
            domEventHandlers: canPick
              ? {
                  mousedown(v, line) {
                    v.dispatch({ selection: { anchor: line.from }, userEvent: 'select.pointer' });
                    v.focus();
                    return true;
                  },
                }
              : {},
          }),
          (editable ? editableCode : readOnlyCode)(snippetLanguage(code, lang ?? track.current)),
          EditorView.contentAttributes.of({ 'aria-label': label, 'aria-readonly': editable ? 'false' : 'true' }),
          EditorView.theme({
            '&': { height: 'auto', maxHeight: '420px' },
            '.cm-answer-line': { backgroundColor: 'var(--highlight)', boxShadow: `inset 4px 0 0 ${C.text}` },
            // The picked line: selection blue plus an outline, not color alone.
            '.cm-picked-line': { backgroundColor: C.selection, outline: `2px solid ${C.text}`, outlineOffset: '-2px' },
            // The line about to run: selection blue plus a thick bar, not color alone.
            '.cm-run-line': { backgroundColor: C.selection, boxShadow: `inset 6px 0 0 ${C.text}` },
          }),
          marksSlot.of(lineMarks(markLines, picked)),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onedit?.(u.state.doc.toString());
            // Only a real user selection picks a line (not the initial cursor).
            if (!pickLine || !u.selectionSet || !u.transactions.some((tr) => tr.isUserEvent('select'))) return;
            picked = u.state.doc.lineAt(u.state.selection.main.head).number;
            pickLine(picked);
          }),
        ],
      }),
    });
    return () => view?.destroy();
  });

  $effect(() => {
    const answer = markLines;
    const pick = picked; // stays marked after submitting
    const run = runLines;
    untrack(() => {
      if (!view) return;
      // Keep the marked line in view only while the snippet is on screen: lessons render every part at once (down the
      // page, or side by side in the comic strip), and scrolling to an off-screen snippet would pull the lesson there.
      const box = host.getBoundingClientRect();
      const strip = host.closest('.sstrip')?.getBoundingClientRect();
      const onScreen =
        box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth && (!strip || (box.right > strip.left && box.left < strip.right));
      const first = onScreen ? run.find((l) => l >= 1 && l <= view!.state.doc.lines) : undefined;
      view.dispatch({
        effects: [
          marksSlot.reconfigure(lineMarks(answer, pick, run)),
          ...(first ? [EditorView.scrollIntoView(view.state.doc.line(first).from, { y: 'nearest' })] : []),
        ],
      });
    });
  });
</script>

<div class="snippet" bind:this={host}></div>

<style>
  /* The editor is never decorated: no texture, filters or animation. */
  .snippet {
    border: var(--border-thin) solid var(--ink);
    border-radius: 6px;
    overflow: hidden;
    background: var(--code-background);
  }
</style>
