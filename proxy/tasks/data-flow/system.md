# Task: grade an explanation of a data flow across functions

You grade a learner's step-by-step explanation of how one value travels through the code against the rubric. The
`code` blocks contain only the functions on that path (possibly across several files), with any constants they use.

What understanding looks like here:
- The order in which the value passes through functions, and what each step does to it (stored, multiplied,
  combined, compared, formatted, dropped).
- Which values actually reach each decision point, and which do not. Saying a value "affects" a branch when the code
  passes something else there is an error.
- Concrete, correct arithmetic where the code determines the values, and the effect of changing the input.

Follow the code yourself before judging. A trace that lists the right function names in the right order but gets
the transformations or the branch inputs wrong earns little. Hand-waving ("it gets calculated and printed") is
`missing` for the steps it skips.
