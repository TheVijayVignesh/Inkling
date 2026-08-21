import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('content');
const tracks = ['js', 'svelte', 'sql'];
const keepByTrackStage = {
  js: {
    1: new Set(['q01', 'q03', 'q04', 'q06']),
    2: new Set(['q01', 'q04', 'q05', 'q06']),
    3: new Set(['q01', 'q02', 'q03', 'q04', 'q06', 'q10']),
  },
  svelte: {
    1: new Set(['q01', 'q02', 'q03', 'q05']),
    2: new Set(['q01', 'q02', 'q05']),
    3: new Set(['q01', 'q02', 'q07', 'q08', 'q09', 'q10']),
  },
  sql: {
    1: new Set(['q01', 'q02', 'q03', 'q05']),
    2: new Set(['q02', 'q04', 'q05']),
    3: new Set(['q01', 'q02', 'q04', 'q05', 'q07', 'q10']),
  },
};

const removedByTrack = {};
for (const track of tracks) {
  const file = path.join(root, track, 'pack.json');
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const before = pack.questions.length;
  const kept = [];
  const removed = [];
  for (const question of pack.questions) {
    if (question.stage >= 1 && question.stage <= 3) {
    const suffix = question.id.slice(-3);
      const isStudio = track === 'svelte' && question.stage === 3 && question.codeRef?.repoId === 'svelte-s3-studio';
      const allowed = isStudio ? new Set(['q01', 'q02', 'q07', 'q09', 'q11', 'q12']) : keepByTrackStage[track][question.stage];
      if (!allowed.has(suffix)) {
        removed.push(question.id);
        continue;
      }
    }
    kept.push(question);
  }
  pack.questions = kept;
  const ids = new Set(kept.map(q => q.id));
  for (const lesson of pack.lessons) {
    lesson.questionIds = lesson.questionIds.filter(id => ids.has(id));
  }
  fs.writeFileSync(file, `${JSON.stringify(pack, null, 2)}\n`);
  removedByTrack[track] = { before, after: kept.length, removed };
}
fs.writeFileSync(path.join(root, 'tools', 'trimmed_questions.json'), `${JSON.stringify(removedByTrack, null, 2)}\n`);
console.log(JSON.stringify(Object.fromEntries(Object.entries(removedByTrack).map(([track, v]) => [track, { before: v.before, after: v.after, removed: v.removed.length }])), null, 2));
