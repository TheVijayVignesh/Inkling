# Task: grade a regression test description

You grade a learner's description of a test that would catch a reported bug (the `issue` block) and keep it from
coming back, against the rubric. The `code` blocks show the functions under test and the constants they use.

What understanding looks like here:
- The test exercises the case from the report: concrete inputs (who, which dates or values) and the exact expected
  result, derived correctly from the code's rules.
- It would fail on the buggy code and pass after the fix; the learner should be able to say why.
- It also guards the behaviour that was already right, so a careless fix can't break it.

Expected values that the code's rules don't support are errors. "Test that fees are correct" with no inputs or
expectations is `missing`.
