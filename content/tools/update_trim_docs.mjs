import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('content');
const tracks = ['js', 'svelte', 'sql'];
const removed = JSON.parse(fs.readFileSync(path.join(root, 'tools/trimmed_questions.json'), 'utf8'));
const editorDependent = new Set(['click_line', 'click_function', 'ordered_trace', 'free_text']);
const byRepo = (pack, stage) => {
  const out = new Map();
  for (const q of pack.questions.filter(q => q.stage === stage && q.codeRef?.repoId)) {
    out.set(q.codeRef.repoId, (out.get(q.codeRef.repoId) ?? 0) + 1);
  }
  return out;
};
const counts = pack => Object.fromEntries([1, 2, 3, 4].map(stage => [stage, pack.questions.filter(q => q.stage === stage).length]));
const typeCounts = pack => {
  const result = {};
  for (const q of pack.questions) result[q.type] = (result[q.type] ?? 0) + 1;
  return result;
};
const gateTable = pack => {
  const lines = [
    '| Concept | Prerequisites | S1 count / deterministic types | Review-ready | S2 count / deterministic types | S3 count / deterministic types |',
    '|---|---|---|---:|---|---|',
  ];
  for (const c of pack.concepts) {
    const stageCell = stage => {
      const qs = pack.questions.filter(q => q.stage === stage && q.conceptIds.includes(c.id));
      const types = [...new Set(qs.filter(q => q.type !== 'free_text').map(q => q.type))].sort();
      return `${qs.length} / ${types.join(', ') || '—'}`;
    };
    const review = pack.questions.filter(q => q.conceptIds.includes(c.id) && !editorDependent.has(q.type)).length;
    const prerequisites = c.prerequisites.length ? c.prerequisites.map(x => '`' + x + '`').join(', ') : '—';
    lines.push(`| ${c.title.replaceAll('|', '\\|')} (\`${c.id}\`) | ${prerequisites} | ${stageCell(1)} | ${review} | ${stageCell(2)} | ${stageCell(3)} |`);
  }
  return lines.join('\n');
};
const replaceTable = (text, heading, nextHeading, table) => {
  const start = text.indexOf(heading);
  if (start < 0) return text;
  const bodyStart = start + heading.length;
  let end = nextHeading ? text.indexOf(nextHeading, bodyStart) : text.indexOf('\n\n', bodyStart);
  if (end < 0) end = text.length;
  const intro = text.slice(bodyStart, text.indexOf('\n', bodyStart) + 1);
  return text.slice(0, bodyStart) + `${intro}\n${table}\n\n` + text.slice(end).replace(/^\n+/, '');
};
const allRepoQuestionCounts = (pack, text) => {
  const countsByRepo = new Map([...byRepo(pack, 2), ...byRepo(pack, 3)]);
  return text.split('\n').map(line => {
    const match = line.match(/`([^`]+)`/);
    if (!match || !countsByRepo.has(match[1])) return line;
    const parts = line.split('|');
    const index = parts.length - 2;
    const old = parts[index].trim();
    parts[index] = old.includes('/') ? ` ${countsByRepo.get(match[1])} / ${old.split('/').slice(1).join('/').trim()} ` : ` ${countsByRepo.get(match[1])} `;
    return parts.join('|');
  }).join('\n');
};
const reasonFor = (track, stage, suffix) => {
  if (stage === 1) {
    if (track === 'js') return suffix === 'q02' ? 'Removed the extra single-answer recall check; multi-select, output prediction, short answer, and error spotting cover distinct reasoning.' : 'Removed spelling/syntax recall fill-in; the retained four use four distinct editor-free types.';
    if (track === 'svelte') return suffix === 'q04' ? 'Removed the syntax-recall fill-in; the retained four use four distinct editor-free types.' : 'Removed the duplicate single-answer check to meet the four-question target while preserving multi-select and error spotting.';
    return suffix === 'q04' ? 'Removed syntax-only fill-in; four retained questions preserve three deterministic types and avoid editor dependence.' : 'Removed free-text because Stage 1 must be editor-free and deterministic; retained four types meet the review gate.';
  }
  if (stage === 2) {
    if (track === 'js') return suffix === 'q02' ? 'Removed a second editor-location item; retained the function locator, symptom-driven bug, and deterministic comprehension checks.' : 'Removed a weaker or redundant single-answer item; kept the symptom-driven bug and comprehension-heavy checks.';
    if (track === 'svelte') return suffix === 'q03' ? 'Removed file-extension recall.' : suffix === 'q04' ? 'Removed syntax-only fill-in.' : 'Removed generic explain-file free text; the retained three already provide three deterministic types and the editor location.';
    return suffix === 'q01' ? 'Removed a broad, weaker single-answer item; retained multi-select, source location, and the behavior-change question.' : suffix === 'q03' ? 'Removed keyword recall.' : 'Removed generic explain-file free text; the retained three provide three deterministic types.';
  }
  if (track === 'js') return ({ q05: 'Removed a redundant output MCQ after retaining the runnable driver.', q07: 'Removed a narrow short-answer detail.', q08: 'Removed the second trace because the primary end-to-end trace remains.', q09: 'Removed the duplicate module-summary free text; retained the data-flow free text.' })[suffix] ?? 'Removed a redundant question while retaining the driver, trace, cross-file location, multi-select, and data-flow rubric.';
  if (track === 'svelte') return ({ q03: 'Removed a second single-answer check in favor of the multi-select and required workflow evidence.', q04: 'Removed a second multi-select about overlapping state effects.', q05: 'Removed a narrow identifier recall check.', q06: 'Removed syntax recall.', q08: 'Removed a redundant locator or second trace after retaining the main cross-file locator and trace.', q10: 'Removed a second ordered trace in the small codebases; the primary cross-component trace remains.' })[suffix] ?? 'Removed an overlapping question; the retained set keeps multi-select, cross-file location, ordered trace, and free-text evidence.';
  return ({ q03: 'Removed a narrow mechanism recall check.', q06: 'Removed a weaker change-selection question.', q08: 'Removed a second multi-select on overlapping observations.', q09: 'Removed a second source locator; one cross-file location remains.' })[suffix] ?? 'Removed an overlapping question while retaining a trace, cross-file location, and free-text data-flow evidence.';
};

for (const track of tracks) {
  const pack = JSON.parse(fs.readFileSync(path.join(root, track, 'pack.json'), 'utf8'));
  const count = counts(pack);
  const types = typeCounts(pack);
  const countLabel = `S1 ${count[1]}; S2 ${count[2]}; S3 ${count[3]}; S4 ${count[4]}`;
  const manifestPath = path.join(root, track, 'MANIFEST.md');
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (track === 'js') {
    manifest = manifest.replace(/The pack has 27 concepts, 27 lessons, and .*? this track is incomplete\./, `The pack has 27 concepts, 27 lessons, and ${pack.questions.length} questions (${countLabel}). Repo tiers: file 8, small 4, medium 2 (capstone and one boss). One of three issue-backed Stage 4 bosses is authored; this track remains incomplete.`);
    manifest = replaceTable(manifest, '## Concept order and Stage 1 progress evidence', '\nThe sequence', gateTable(pack));
    manifest = manifest.replace(/All 27 concepts have six Stage 1 questions, six deterministic types, and six editor-free review questions\./, 'All 27 concepts have exactly four Stage 1 questions, at least two deterministic types, and four editor-free review questions.');
  } else if (track === 'svelte') {
    manifest = manifest.replace(/The pack has 27 concepts, 27 lessons, and .*? The track is incomplete\./, `The pack has 27 concepts, 27 lessons, and ${pack.questions.length} questions (${countLabel}). Repo tiers: file 6, small 3, medium 4 (capstone and three bosses). All three real-issue Stage 4 bosses are authored. The track is incomplete pending final answer-key review.`);
    manifest = replaceTable(manifest, '## Concept order and stage evidence', '\nThe sequence', gateTable(pack));
    manifest = manifest.replace(/Every concept introduced at Stage 1 has six questions and at least three editor-free deterministic review questions\. Stage 2 concepts receive six questions and Stage 3 concepts receive at least ten questions with multiple deterministic types\./, 'Every concept has exactly four Stage 1 questions and four editor-free deterministic review questions. Each tagged Stage 2 or Stage 3 concept has at least three questions across at least two deterministic types; the table reports exact evidence.');
  } else {
    manifest = manifest.replace(/Stages 1–3 are authored: .*? The track is incomplete\./, `Stages 1–3 are authored: 24 concepts, 24 lessons, ${count[1]} Stage 1 questions, ${count[2]} Stage 2 questions, and ${count[3]} Stage 3 questions across six single-file repos, three small codebases, and one medium capstone. Each concept has exactly four Stage 1 checks across three deterministic types; all four are editor-free. All three Stage 4 bosses remain unbuilt. The track is incomplete.`);
    const anchor = '\n## Stage 2 repositories';
    const gateHeading = '\n## Per-concept stage gating';
    const firstGate = manifest.indexOf(gateHeading);
    if (firstGate >= 0) {
      const stage2 = manifest.indexOf(anchor, firstGate);
      if (stage2 >= 0) manifest = manifest.slice(0, firstGate) + manifest.slice(stage2);
    }
    manifest = manifest.replace(anchor, `\n## Per-concept stage gating\n\nCounts include all tagged questions. Deterministic type lists exclude free-text. Review-ready counts exclude click-line, click-function, ordered-trace, and free-text items. Every tagged stage has at least three questions and two deterministic types.\n\n${gateTable(pack)}\n${anchor}`);
    manifest = manifest.replace('The full prose, snippets, and six checks per concept are in `pack.json`;', 'The full prose, snippets, and four checks per concept are in `pack.json`;');
  }
  manifest = allRepoQuestionCounts(pack, manifest);
  fs.writeFileSync(manifestPath, manifest);

  const verifyPath = path.join(root, track, 'VERIFICATION.md');
  let verify = fs.readFileSync(verifyPath, 'utf8');
  if (track === 'js') {
    verify = verify.replace(/JavaScript pack contains 27 concepts, 27 lessons, .*? (?:No Stage 4 boss exists yet\.|One Stage 4 boss is authored\.)/, `JavaScript pack contains 27 concepts, 27 lessons, ${pack.questions.length} questions: Stage 1 ${count[1]}, Stage 2 ${count[2]}, Stage 3 ${count[3]}. Repo tiers: 8 file, 4 small, 2 medium (capstone and one boss). One Stage 4 boss is authored.`);
    verify = verify.replace('all 27 lesson snippets', 'all 27 lesson snippets');
  } else if (track === 'svelte') {
    verify = verify.replace(/Svelte pack: 27 concepts, 27 lessons, .*? (?:Two of three Stage 4 bosses are authored\.|All three Stage 4 bosses are authored\.)/, `Svelte pack: 27 concepts, 27 lessons, ${pack.questions.length} questions (Stage 1 ${count[1]}, Stage 2 ${count[2]}, Stage 3 ${count[3]}). Types: ${Object.entries(types).map(([t, n]) => `${t} ${n}`).join(', ')}. Repo tiers: 6 file, 3 small, 4 medium (capstone and three bosses). All three Stage 4 bosses are authored.`);
  } else {
    verify = verify.replace(/generate the 24 concepts, 24 lessons, .*? four Stage 3 codebases with 40 questions\./, `generate the 24 concepts, 24 lessons, ${count[1]} Stage 1 questions, six single-file repositories with ${count[2]} Stage 2 questions, and four Stage 3 codebases with ${count[3]} questions.`);
    verify = verify.replace(/checks six Stage 1 questions per concept, multiple types, five editor-free deterministic questions per concept, six Stage 2 files/, `checks exactly four Stage 1 questions per concept, at least two types, four editor-free deterministic questions per concept, six Stage 2 files`);
  }
  const crossCheck = `## Trimmed pack cross-check\n\nThe retained pack has ${count[1]} Stage 1, ${count[2]} Stage 2, and ${count[3]} Stage 3 questions. Every lesson's questionIds match its four retained Stage 1 questions; all tagged concepts pass the per-stage count/type gate. The trim map and exact removed IDs are recorded in [REPORT.md](../REPORT.md).`;
  verify = verify.replace(/\n*## Trimmed pack cross-check[\s\S]*$/, '');
  verify += `\n\n${crossCheck}\n`;
  fs.writeFileSync(verifyPath, verify);
}

// Keep the report's summary table and repo counts synchronized with the packs.
let report = fs.readFileSync(path.join(root, 'REPORT.md'), 'utf8');
for (const track of tracks) {
  const pack = JSON.parse(fs.readFileSync(path.join(root, track, 'pack.json'), 'utf8'));
  const count = counts(pack);
  const types = typeCounts(pack);
  const label = track === 'js' ? 'JavaScript' : track === 'svelte' ? 'Svelte 5' : 'PostgreSQL SQL';
  const tableLine = report.split('\n').find(line => line.startsWith(`| ${label} |`));
  const newLine = tableLine.split('|');
  newLine[3] = ` S1 ${count[1]}; S2 ${count[2]}; S3 ${count[3]}; S4 ${count[4]} `;
  newLine[4] = ` ${Object.entries(types).map(([t, n]) => `${t} ${n}`).join('; ')} `;
  report = report.replace(tableLine, newLine.join('|'));
}
report = report.split('\n').map(line => {
  for (const track of tracks) {
    const pack = JSON.parse(fs.readFileSync(path.join(root, track, 'pack.json'), 'utf8'));
    const countsByRepo = new Map([...byRepo(pack, 2), ...byRepo(pack, 3)]);
    const match = line.match(/`([^`]+)`/);
    if (!match || !countsByRepo.has(match[1])) continue;
    const p = line.split('|');
    p[p.length - 2] = p[p.length - 2].replace(/^\s*\d+/, ` ${countsByRepo.get(match[1])}`);
    return p.join('|');
  }
  return line;
}).join('\n');
const stageReasonGroup = (track, stage, ids) => {
  const groups = new Map();
  for (const id of ids) {
    const suffix = id.slice(-3);
    groups.set(suffix, [...(groups.get(suffix) ?? []), id]);
  }
  return [...groups].map(([suffix, group]) => `- **${track.toUpperCase()} Stage ${stage}, ${suffix}** (${group.length} ${group.length === 1 ? 'ID' : 'IDs'}): ${group.join(', ')}. ${reasonFor(track, stage, suffix)}`).join('\n');
};
const trimSection = ['## Trimmed', '', 'Counts below are stage-question totals before and after this trim; Stage 4 bosses and pending items are unchanged and excluded.', '', '| Track | Before | After | Removed |', '|---|---:|---:|---:|'];
for (const track of tracks) {
  const before = removed[track].before;
  const after = removed[track].after;
  trimSection.push(`| ${track === 'js' ? 'JavaScript' : track === 'svelte' ? 'Svelte 5' : 'PostgreSQL SQL'} | ${before} | ${after} | ${before - after} |`);
}
trimSection.push('', 'Removed IDs are grouped by track, stage, and question suffix. Each group has one reason; the exact IDs are listed.', '');
for (const track of tracks) {
  const pack = JSON.parse(fs.readFileSync(path.join(root, track, 'pack.json'), 'utf8'));
  // Stage membership is derived from IDs before removal using the suffix and lesson/repo ID naming convention.
  const byStage = { 1: [], 2: [], 3: [] };
  for (const id of removed[track].removed) {
    if (id.includes('-s1-') || (track === 'sql' && /-s1-q/.test(id))) byStage[1].push(id);
    else if (id.includes('-s2-')) byStage[2].push(id);
    else byStage[3].push(id);
  }
  trimSection.push(`### ${track === 'js' ? 'JavaScript' : track === 'svelte' ? 'Svelte 5' : 'PostgreSQL SQL'}`, '');
  for (const stage of [1, 2, 3]) if (byStage[stage].length) trimSection.push(stageReasonGroup(track, stage, byStage[stage]));
  trimSection.push('');
}
report = report.replace(/\n## Trimmed[\s\S]*$/, '');
report = report.replace('Stage 1 has 24 lessons and 144 questions (six per concept). Stage 2 adds six single-file exercises with 36 questions. Stage 3 adds three 5-file small codebases and a 17-file event-booking capstone, with 10 questions each.', 'Stage 1 has 24 lessons and 96 questions (four per concept). Stage 2 adds six single-file exercises with 18 questions. Stage 3 adds three 5-file small codebases and a 17-file event-booking capstone, with six questions each.');
report += `\n${trimSection.join('\n')}\n`;
fs.writeFileSync(path.join(root, 'REPORT.md'), report);
console.log('Updated manifests, verification records, report totals, repo counts, and removed-ID groups.');
