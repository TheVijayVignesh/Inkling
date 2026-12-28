# Writing and verifying lessons

Start with an existing lesson that teaches a similar skill. Use the same track’s helpers so examples compile in the environment the learner will see.

```sh
pnpm content:inspect js --list
pnpm content:inspect js js-values-copy
pnpm content:inspect js js-s2-agenda
```

The inspector reads the built pack. Add `--keys` during review to include answers and grading evidence. Keep that output out of learner-facing material.

## What to edit

| Change | Source |
| --- | --- |
| Order, titles and prerequisites | `content/<track>/src/chapters.mjs` where provided |
| Lesson explanations and examples | `src/steps/` inside the track |
| Concept checks | `src/stage1/` |
| File and repository exercises | `src/stage2/`, `src/stage3/` and `repos/<id>/files/` |
| Boss report, rendering and verification | `src/bosses/`, `bosses/<id>/` and the matching repository snapshot |

For instance, the [calendar exercise](../content/js/repos/js-s2-agenda/files/src/index.js) keeps the buggy comparator on purpose. Fixing that function in the teaching fixture would remove the bug the learner is supposed to find.

## Review the question before its key

- Write the prediction first. Point to the earlier explanation that gives a new learner enough information to answer it.
- Run the exact snippet, including imports, inputs and setup. Verify error messages against the pinned toolchain.
- For a line selection, check the answer in The Study. If two lines genuinely explain the symptom, refine the prompt or accept both.
- Keep the project briefing neutral. Describe observable behavior without identifying the faulty statement.
- For a boss, reproduce the symptom on the snapshot and verify that the reference patch changes it. Keep the upstream source, license, patch and artwork attribution together.
- Preserve stable IDs. They connect saved attempts to the curriculum. Inspect changed keys and coverage before accepting regenerated output.

## Build one track

These commands operate on JavaScript. Replace `js` with the appropriate track ID from the [registry](../shared/tracks.ts). Run the steps affected by your edit, in order.

```sh
node content/tools/build-stage1.mjs js --dry-run
node content/tools/build-stage1.mjs js
node content/tools/build-stages.mjs js
node content/tools/build-bosses.mjs js
node scripts/publish-content.mjs js
git diff --stat -- content/js public/content/js
```

The builders can update packs, verification reports, repository metadata and recorded outputs. Read the diff. A documentation-backed claim that cannot be executed should retain its source and rationale in the track’s verification records.

## Publish and check

`pnpm content:publish` republishes all tracks from the built packs. It does not author lessons or regenerate source keys. The publisher prepares a replacement directory before moving it into place. A failed copy leaves the previous output untouched. Avoid simultaneous publishers writing to the same destination.

For an isolated preview, run `INKLING_PUBLIC_ROOT=/tmp/inkling-preview pnpm content:publish` and inspect the resulting `content/` folder. Run `pnpm test:content` and the corresponding curriculum browser tests before merging.
