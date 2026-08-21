# Enrollment review workflow

This SQL project stores applications, reviewer decisions, and the final disposition.

## Flow
- Schema constraints protect one application per learner and one review per reviewer.
- The write routine records a review and returns its identifier.
- The audit query reports applications and their decision state.

The service reads the report after a review is committed.
