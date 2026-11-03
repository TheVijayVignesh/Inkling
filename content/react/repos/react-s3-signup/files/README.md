# signup

A three-step signup form (account, profile, review) built on React 19 form actions. Each step validates its own fields; the last step creates the account through a fake API.

- `src/signup/SignupWizard.jsx` holds the step and the values.
- `src/signup/steps/` has one component per step.
- `src/signup/actions.js` and `validators.js` hold the form actions and the rules.
- `src/signup/api.js` is the fake API.
