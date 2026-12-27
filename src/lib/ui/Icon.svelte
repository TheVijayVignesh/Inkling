<script lang="ts">
  // The app's own icon set (see icons.ts): inline SVG, no files, no network. Decorative by default; pass `label` when the
  // icon stands alone and carries meaning.
  import { ICONS, type IconName } from './icons';

  interface Props {
    name: IconName;
    size?: number;
    label?: string;
  }

  let { name, size = 20, label }: Props = $props();
</script>

<svg
  class="icon"
  viewBox="0 0 24 24"
  width={size}
  height={size}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden={label ? undefined : 'true'}
  role={label ? 'img' : undefined}
  aria-label={label}
  focusable="false"
>
  {@html ICONS[name]}
</svg>

<style>
  .icon {
    flex: none;
    display: inline-block;
    vertical-align: middle;
  }
</style>
