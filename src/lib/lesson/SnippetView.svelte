<script lang="ts">
  // Read-only code block for lessons and questions. With `pickLine`, clicking a line (or its number) or moving the
  // cursor with the keyboard picks that line, for spot-the-error answers.
  import { onMount, untrack } from 'svelte';
  import { Compartment, EditorState, type Extension } from '@codemirror/state';
  import { EditorView, lineNumbers, Decoration } from '@codemirror/view';
  import { readOnlyCode, snippetLanguage } from '../ide/editorSetup';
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
  }

  let { code, label, pickLine, markLines = [], initialPick = null, lang }: Props = $props();
  let host: HTMLDivElement;
  let view: EditorView | undefined;
  // svelte-ignore state_referenced_locally
  let picked = $state<number | null>(initialPick);
  const marksSlot = new Compartment();

  function lineMarks(answer: number[], pick: number | null): Extension {
    return EditorView.decorations.of((v) => {
      const n = v.state.doc.lines;
      const ranges = [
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
          readOnlyCode(snippetLanguage(code, lang ?? track.current)),
          EditorView.contentAttributes.of({ 'aria-label': label, 'aria-readonly': 'true' }),
          EditorView.theme({
            '&': { height: 'auto', maxHeight: '420px' },
            '.cm-answer-line': { backgroundColor: 'var(--highlight)', boxShadow: `inset 4px 0 0 ${C.text}` },
            // The picked line: selection blue plus an outline, not color alone.
            '.cm-picked-line': { backgroundColor: C.selection, outline: `2px solid ${C.text}`, outlineOffset: '-2px' },
          }),
          marksSlot.of(lineMarks(markLines, picked)),
          EditorView.updateListener.of((u) => {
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
    untrack(() => view?.dispatch({ effects: marksSlot.reconfigure(lineMarks(answer, pick)) }));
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
