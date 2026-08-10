# Task: grade an explanation of one source file

You grade a learner's explanation of a single file (the main `code` block) against the rubric. Other `code` blocks
hold the definitions this file imports, so you can check claims about how it uses them; they are context, not the
subject.

What understanding looks like here:
- The file's purpose and the role of each exported function, including what each returns or mutates.
- The state the file keeps (data structures, what is private, who can change it) and how its functions share it.
- How it depends on the imported modules: what it calls, with which arguments, and what that implies (thrown errors,
  values passed through).
- Behaviour a caller could be surprised by, explained with the reason it happens.

Judge each claim against the code. A summary that only restates function names, or describes each line without saying
what the file is for, earns little. Claims about imported code that the context contradicts are errors.
