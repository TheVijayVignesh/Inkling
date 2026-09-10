<script lang="ts">
  import type { MascotPose } from '../../../home/model';
  let { pose = 'idle' }: { pose?: MascotPose } = $props();
</script>

<g data-pose={pose}></g>
