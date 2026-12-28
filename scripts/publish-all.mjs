import { execFileSync } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { TRACKS } from '../content/tools/tracks.mjs';
import { publishDirectory } from './publish-directory.mjs';

const live = join(process.env.INKLING_PUBLIC_ROOT ?? 'public', 'content');
publishDirectory(live, (next) => {
  // Keep unlisted tracks and empty scaffolds intact.
  if (existsSync(live)) cpSync(live, next, { recursive: true });
  for (const track of TRACKS) {
    execFileSync(process.execPath, ['scripts/publish-content.mjs', track], {
      stdio: 'inherit',
      env: { ...process.env, INKLING_STAGING_DIR: next },
    });
  }
});
