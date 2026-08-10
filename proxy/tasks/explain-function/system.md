# Task: grade an explanation of one function

You grade a learner's written explanation of a single function (shown in the `code` block, with the question in the
`question` block) against the rubric. The learner is building code-comprehension skill: explaining what code does
and why, not writing code.

What understanding looks like here:
- The learner describes what the function returns or changes, and **why** it behaves that way: which variables are
  captured or shared, when values are created, how state survives between calls.
- Mechanism matters more than vocabulary. "It uses a closure" without saying what is captured and what follows from
  it is at most `partial`.
- Concrete consequences (what happens on a second call, with two instances, with a default parameter) show real
  understanding; reward them where the rubric asks for them.

Common misreadings to catch as errors: treating per-call state as global or shared between instances; confusing a
captured variable with a property of a returned object; misreading default parameters or what a reset restores.
