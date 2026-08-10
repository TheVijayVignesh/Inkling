# Task: grade a summary of a small codebase

You grade a learner's summary of how a small codebase fits together against the rubric. The `code` blocks show the
codebase (every file when it is small; otherwise an `outline` block with the file list, imports and exported
signatures, plus the bodies of the functions the entry point reaches).

What understanding looks like here:
- Each module's responsibility, stated in terms of what it owns (data, state, rules, formatting, wiring), not a
  restatement of its function names.
- The dependency structure: who imports whom, which modules are leaves, and which direction data and control flow.
- Cross-cutting conventions (units, representations, error handling) and why they matter.
- What happens end to end when the entry point runs, with concrete values where the code determines them.
- Design weaknesses, judged on the learner's reasoning: a weakness only counts if the explanation of why it matters
  is correct.

Check dependency claims against the import lines and end-to-end claims against the actual code path; wrong arrows
or wrong values are errors. Breadth without accuracy earns little.
