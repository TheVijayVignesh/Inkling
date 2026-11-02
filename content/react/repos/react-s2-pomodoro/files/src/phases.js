export const PHASES = {
  focus: { label: 'Focus', hint: 'Work on one thing.' },
  break: { label: 'Short break', hint: 'Stand up and look away from the screen.' },
  longBreak: { label: 'Long break', hint: 'Step away for a proper rest.' },
};

export const DEFAULT_LENGTHS = { focus: 25 * 60, break: 5 * 60, longBreak: 15 * 60 };

/**
 * The phase that follows `phase`. `completed` counts finished focus sessions;
 * every `cyclesBeforeLong`-th one earns the long break.
 */
export function nextPhase(phase, completed, cyclesBeforeLong) {
  if (phase !== 'focus') return 'focus';
  // completed is 0 when the first session was skipped, and 0 is a multiple of everything.
  const earnedLong = completed > 0 && completed % cyclesBeforeLong === 0;
  return earnedLong ? 'longBreak' : 'break';
}

/** 1500 -> "25:00", 65 -> "1:05". Negative input counts as zero. */
export function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
