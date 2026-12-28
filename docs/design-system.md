# Inkling’s visual language

Inkling uses the layout of a comic page. The map and characters attract attention, the panels establish reading order, and the editor stays visually quiet. Before adding a new component, look for a similar interaction in the [UI library](../src/lib/ui).

## Type and color

| Role | Typeface | Use |
| --- | --- | --- |
| Display | Bangers | Stage headings, map plates and short labels |
| Interface | Comic Neue | Navigation, controls and feedback |
| Reading | Atkinson Hyperlegible Next | Lessons, issue reports and longer explanations |
| Code | IBM Plex Mono | CodeMirror, input and console output |

Fonts are [bundled locally](../src/styles/fonts.ts). Use the [CSS tokens](../src/styles/tokens.css) for spacing, surfaces, ink, borders and focus indicators. The [palette definitions](../src/lib/theme/palettes.ts) supply light and dark variants. Code colors are [independent of the selected accent](../src/lib/ide/codeColors.ts).

## Interaction rules

- **Show prerequisites.** Keep locked content visible and explain the next action in words. A dimmed card alone leaves the learner guessing.
- **Keep the answer visible.** After submitting a check, keep the prompt, attempt and feedback close together. Avoid moving focus away from the result.
- **Preserve keyboard access.** Use links for navigation and buttons for actions. When a dialog closes, return focus to its opener. Check the tab order after resizing.
- **Respect reduced motion.** A map entrance, a boss reaction or a tutorial transition must still communicate the resulting state when motion is disabled.
- **Separate preview from ownership.** Trying on an outfit changes the preview. Buying and equipping are explicit actions.

## Reviewing a visual change

Check the affected screen in both appearance modes, at phone width and on a laptop. For editor changes, open a repository with a long filename, switch tabs and run a program. For map changes, try a new profile, a returning learner and a track with a review due.

```sh
pnpm exec vitest run tests/unit/palettes.test.ts tests/unit/home-mainland.test.ts
pnpm exec playwright test tests/e2e/dark.spec.ts tests/e2e/theme.spec.ts
```

Playwright saves captures under `test-results/`. Select images for the README deliberately. Use dark mode, a fresh test profile and a viewport that shows the relevant interaction. Keep source artwork in the [avatar](../src/lib/avatar/art) and [boss](../src/lib/boss/art) components.
