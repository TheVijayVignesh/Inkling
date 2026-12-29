[![Inkling: Read code. Hunt bugs.](docs/readme/hero.png)](https://vijayvignesh.me/inkling)

<div align="center">

**[Open Inkling](https://vijayvignesh.me/inkling)** &nbsp; · &nbsp; [Example](#try-one-the-calendar-bug) &nbsp; · &nbsp; [Setup](#run-locally) &nbsp; · &nbsp; [Docs](#docs)

</div>

Traditional coding courses focus on writing syntax from scratch. When AI can already write the code, the harder and more useful skill is understanding how things actually work under the hood: reading an existing codebase, following what it does, and tracing errors yourself when something breaks.

**Inkling** is built for that. Across eight languages ([Python](https://vijayvignesh.me/inkling#/track?track=py), [JavaScript](https://vijayvignesh.me/inkling#/track?track=js), [Svelte](https://vijayvignesh.me/inkling#/track?track=svelte), [React](https://vijayvignesh.me/inkling#/track?track=react), [SQL](https://vijayvignesh.me/inkling#/track?track=sql), [C](https://vijayvignesh.me/inkling#/track?track=c), [C++](https://vijayvignesh.me/inkling#/track?track=cpp), and [Rust](https://vijayvignesh.me/inkling#/track?track=rust)), you start by predicting what small snippets will do, then move into multi-file codebases and real open-source bug reports to trace data flow and pinpoint root causes yourself.

<table>
<tr>
<td width="50%" valign="top">

[![A JavaScript lesson on copies and shared objects, with the result of a run](docs/readme/lesson.png)](docs/readme/lesson.png)

**Learn how a language works**<br>
Read short explanations, predict what a snippet will print, and run it in the browser to test your mental model.

</td>
<td width="50%" valign="top">

[![The Study showing a calendar function, a line selection and console output](docs/readme/study.png)](docs/readme/study.png)

**Trace code and isolate bugs**<br>
Open multi-file projects in The Study, follow references, run test cases, and pin the exact line that explains a failure.

</td>
</tr>
</table>

<details>
<summary><strong>More screenshots: language map and real-world bug cases</strong></summary>

<table>
<tr>
<td width="50%" valign="top">

[![Dark mode world map with eight programming tracks](docs/readme/map.png)](docs/readme/map.png)

**Eight language tracks**<br>
Start with any language. Each track remembers where you left off.

</td>
<td width="50%" valign="top">

[![A debugging case in the qs query string parser](docs/readme/boss.png)](docs/readme/boss.png)

**Real-world debugging cases**<br>
Trace an open-source bug report across files, explain the root cause, and design a test that catches it.

</td>
</tr>
</table>

</details>

**326 lessons**, **2,795 exercises**, and **24 real-world debugging cases**, with daily practice and spaced review to reinforce earlier concepts. Runs in the browser with no account required.

## Try one: the calendar bug

Two appointments, half an hour apart. The calendar puts **B** first. Is it right?

```js
const slots = [
  { id: 'A', start: '2025-03-01T01:00:00+02:00' },
  { id: 'B', start: '2025-02-28T23:30:00Z' },
];

const sorted = [...slots].sort((a, b) =>
  a.start.localeCompare(b.start)
);
console.log(sorted.map(slot => slot.id)); // ['B', 'A']
```

<details>
<summary><strong>Reveal the bug and the fix</strong></summary>

**A starts first.** Subtract two hours from its local time and you cross midnight. In UTC, A starts at 23:00 on February 28 and B starts at 23:30.

The comparator sees February before March because it sorts the text. Compare the instants instead.

```js
const sorted = [...slots].sort((a, b) =>
  Date.parse(a.start) - Date.parse(b.start)
);
```

A useful regression test would pass these same appointments to [the original function](content/js/repos/js-s2-agenda/files/src/index.js#L20-L22) in both orders. Both runs should return A, then B.

</details>

## Run locally

Run these commands from the repository root with Node.js 24+ and pnpm 10.28.0.

```sh
pnpm install --frozen-lockfile
pnpm dev --port 5180 --strictPort
```

Open **[localhost:5180](http://localhost:5180)**. This starts Vite and a [local proxy](proxy) on port 8797. All tracks and automatic checks work without API keys.

<details>
<summary><strong>Hosted mode, written answers and AI tutor setup (BYOK)</strong></summary>

Automatic checks work everywhere without any API keys. To enable the **AI Tutor** and **written-answer rubric grading**—even on the hosted static site—open **Settings → AI Tutor & Grading**:

- **1-click OpenRouter**: click **Connect with OpenRouter** (OAuth PKCE, no copy-paste; includes free models).
- **Free-tier API keys**: paste a key from **Google Gemini** (AI Studio) or **Groq**.
- **Other cloud providers**: **OpenAI**, **Anthropic (Claude)**, or any **Custom OpenAI-compatible** endpoint (Cerebras, Mistral, DeepSeek, Together, LiteLLM, etc.).
- **Local / private models (no key)**: **Ollama** (`http://localhost:11434/v1`) or **LM Studio** (`http://localhost:1234/v1`).

Browser keys are stored only in your browser (`localStorage`, or tab-only `sessionStorage`) and sent directly to your chosen provider—never to Inkling.

If you run locally with `pnpm dev`, you can also configure keys in `proxy/.env` (or shell env vars like `GEMINI_API_KEY`) using the [local proxy config](proxy/config.json), which also supports CORS-restricted providers like NVIDIA NIM.

To run the static frontend alone without the local proxy:

```sh
VITE_INKLING_PROXY=off pnpm dev:web --port 5180 --strictPort
```

</details>

<details>
<summary><strong>Save progress or move it to another browser</strong></summary>

Inkling stores progress in IndexedDB. Changing the browser, hostname or port gives you a different save. That’s why the dev command uses `--strictPort`.

Before clearing site data, go to **Settings → Backups → Download a copy**. Choose **Restore from a file** in the destination browser.

The local proxy also saves snapshots in `~/.inkling/progress.sqlite`. It keeps the latest 50 snapshots and a daily copy for 60 days. An empty browser restores the latest backup automatically. To change the database path, set `INKLING_PROGRESS_DB`.

</details>

## Docs

[Contributing](CONTRIBUTING.md) · [Architecture](docs/architecture.md) · [Writing lessons](docs/authoring-content.md) · [Grading](docs/grading.md) · [Design system](docs/design-system.md) · [Third-party licenses](docs/LICENSES.md)

## License

Licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE). Third-party dependencies and upstream bug snapshots keep their original licenses; see [docs/LICENSES.md](docs/LICENSES.md).
