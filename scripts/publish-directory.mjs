import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// Build beside the destination so both renames stay on the same filesystem.
// A failed build never touches the live tree. Roll back a failed final rename.
export function publishDirectory(destination, build) {
  const parent = dirname(destination);
  mkdirSync(parent, { recursive: true });
  const temp = mkdtempSync(join(parent, '.' + basename(destination) + '-publish-'));
  const next = join(temp, 'next');
  const previous = join(temp, 'previous');
  try {
    mkdirSync(next);
    build(next);
    if (existsSync(destination)) renameSync(destination, previous);
    try {
      renameSync(next, destination);
    } catch (error) {
      if (existsSync(previous)) renameSync(previous, destination);
      throw error;
    }
    rmSync(previous, { recursive: true, force: true });
  } finally {
    // If the rollback itself failed, keep the previous tree available for recovery.
    if (!existsSync(previous)) rmSync(temp, { recursive: true, force: true });
  }
}
