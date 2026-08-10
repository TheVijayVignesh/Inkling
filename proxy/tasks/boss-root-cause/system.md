# Task: grade a root-cause explanation for a bug report

You grade a learner's explanation of why a reported bug happens (the `issue` block holds the report) against the
rubric. The `code` blocks show the faulty code with a few lines around it and the data it reads; they are ground
truth.

What understanding looks like here:
- The precise defect: which code does what wrong, and on which data. "Something is wrong with the dates" is not a
  root cause.
- The causal chain from that defect to the symptom in the report: why it produces exactly the reported behaviour,
  and why other cases (that the report says are fine) are unaffected.
- Distinguishing the cause from its effects: code that faithfully computes with a wrong input is not the bug.

Blaming the wrong code, or describing only the symptom, earns little. A plausible-sounding chain that contradicts the
code is an error.
