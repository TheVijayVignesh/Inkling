# Task: grade a plan for fixing a bug

You grade a learner's plan to fix a reported bug (the `issue` block) against the rubric. The `code` blocks show the
faulty code; the `reference_fix` block is the fix that was actually made. Use it as ground truth, but credit any fix
that is equally correct: the learner never saw it.

What understanding looks like here:
- The change targets the cause, not a symptom (no special-casing the reported example, no patching downstream
  calculations that were correct).
- The plan is specific enough to carry out: which code changes, and to what.
- Scope: what should stay unchanged, and why, and any other place the same mistake would need fixing.

A fix that would also change correct behaviour, or that only hides the symptom, is an error. A vague plan ("fix the
member check") is at most `partial`.
