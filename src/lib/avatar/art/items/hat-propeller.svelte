<script lang="ts">
  // Propeller beanie: red and gold quartered dome, white band, info-colour propeller. Head slot-local.
  import { INFO, INK, RED, REWARD, W } from '../colors';
</script>

<g stroke={INK} stroke-width="2.5" stroke-linejoin="round">
  <path d="M-23 2 A23 22 0 0 1 23 2 Z" fill={RED} />
  <path d="M-8 -17 Q-14 -8 -14 2 L0 2 L0 -20 Q-4 -20 -8 -17 Z M8 -17 Q14 -8 14 2 L0 2 L0 -20 Q4 -20 8 -17 Z" fill={REWARD} stroke-width="1.6" />
  <path d="M-23 2 A23 22 0 0 1 23 2" fill="none" />
  <rect x="-24" y="-2" width="48" height="6" rx="3" fill={W} />
  <rect x="-1.5" y="-28" width="3" height="8" fill={INK} stroke-width="1" />
  <ellipse cx="-10" cy="-29" rx="10" ry="3.5" fill={INFO} />
  <ellipse cx="10" cy="-29" rx="10" ry="3.5" fill={INFO} />
  <circle cx="0" cy="-29" r="2.5" fill={REWARD} />
</g>
