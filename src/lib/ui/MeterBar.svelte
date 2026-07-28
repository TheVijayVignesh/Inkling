<script lang="ts">
  // Shared bar for XP and boss HP. Not exported as a public component.
  interface Props {
    value: number;
    max: number;
    label: string;
    valueText: string;
    fill: string;
    durationVar: string;
    width?: string;
  }

  let { value, max, label, valueText, fill, durationVar, width = '200px' }: Props = $props();
  const pct = $derived(max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0);
</script>

<div
  class="meter"
  role="progressbar"
  aria-label={label}
  aria-valuemin={0}
  aria-valuemax={max}
  aria-valuenow={value}
  aria-valuetext={valueText}
  style:width
>
  <div
    class="fill"
    class:edge={pct > 0 && pct < 100}
    style:width="{pct}%"
    style:background={fill}
    style:transition-duration="var({durationVar})"
  ></div>
</div>

<style>
  .meter {
    height: 18px;
    border: var(--border) solid var(--ink);
    border-radius: var(--radius);
    background: var(--panel);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    transition-property: width;
    transition-timing-function: ease-out;
  }
  /* Ink edge so the fill boundary is visible: yellow vs white alone is 1.38:1. */
  .edge {
    border-right: var(--border-thin) solid var(--ink);
  }
</style>
